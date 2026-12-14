// Penyimpan data langsung dari Firebase: ambil berkala (tiap 15 detik, sama dengan interval kirim ESP32), tulis aksi pengguna.
// Terpisah dari React agar bisa diuji; hooks/useDryerLive.js hanya membungkusnya.
import * as fb from './firebase'
import {build,pickCur,sessionIds} from './live'
import {TG,pad,targetW} from './sim'
import {MAXGAP,nextOf,weighOn} from './weigh'
export const DEV='esp32_1'
const HEAD={h:'heater',f:'fan',d:'motor',v:'valve'}
const FINISH_HOLD_SEC=120
export function createLive({onAuth,onChange,readOnly=false}){
  const d={readings:{},monReadings:{},fin:{},loaded:false,err:null,finishSince:null,finishSid:null,holdCut:false}
  let S=build({},Date.now()/1000,{loaded:false,ro:readOnly}),busy=false,timer=null,scaleTimer=null,scaleBusy=false,dead=false
  const rebuild=()=>{S=build(d,Date.now()/1000,{loaded:d.loaded,err:d.err,logout:onAuth,ro:readOnly});if(!dead&&onChange)onChange()}
  const fail=e=>{if(e.message==='AUTH'){dead=true;clearInterval(timer);clearInterval(scaleTimer);onAuth&&onAuth()}else d.err=e.message==='DENIED'?'denied':'net'}
  async function pollScale(){
    if(dead||scaleBusy)return;scaleBusy=true
    try{
      const w=await fb.get('device_status/'+DEV+'/weight_g')
      if(typeof w==='number'&&Number.isFinite(w)){d.device={...(d.device||{}),weight_g:w};rebuild()}
    }catch{}finally{scaleBusy=false}
  }
  async function load(){
    if(busy)return;busy=true
    try{
      const[sessions,active,device,commands,rKeys]=await Promise.all([fb.get('sessions'),fb.get('active_session'),fb.get('device_status/'+DEV),fb.get('commands/'+DEV),fb.get('readings','&shallow=true')])
      Object.assign(d,{sessions:sessions||{},active,device,commands})
      for(const id of Object.keys(d.sessions)){
        const run=(d.sessions[id]||{}).status==='run',rd=d.readings[id]
        if(!rd||(!run&&!d.fin[id])){d.readings[id]=(await fb.get('readings/'+id))||{};d.fin[id]=!run}   // sesi baru atau baru selesai: ambil lengkap sekali
        else if(run){const ks=Object.keys(rd).sort(),last=ks[ks.length-1]   // sesi berjalan: hanya yang lebih baru dari yang sudah ada
          Object.assign(rd,(await fb.get('readings/'+id,last?fb.q$key(fb.qStart(last)):''))||{})}}
      // Mode monitoring tanpa sesi: ambil node readings di luar daftar sessions (mis. readings/monitor atau timestamp langsung)
      const extraKeys=Object.keys(rKeys||{}).filter(k=>!d.sessions[k])
      const flatTs=extraKeys.filter(k=>Number.isFinite(Number(k)))
      if(flatTs.length){
        const rd=d.readings._raw||(d.readings._raw={}),ks=Object.keys(rd).sort(),last=ks[ks.length-1]
        const res=(await fb.get('readings',fb.q$key(last?fb.qStart(last):'&limitToLast=120')))||{}
        for(const k of Object.keys(res))if(Number.isFinite(Number(k)))rd[k]=res[k]
      }
      for(const k of extraKeys.filter(k=>!Number.isFinite(Number(k)))){
        const rd=d.readings[k]||(d.readings[k]={}),ks=Object.keys(rd).sort(),last=ks[ks.length-1]
        Object.assign(rd,(await fb.get('readings/'+k,last?fb.q$key(fb.qStart(last)):''))||{})
      }
      // Jika ESP32 hanya menulis ke device_status, simpan titik monitoring di memori agar grafik tetap terisi
      if(device&&['temp_1','temp_2','temp_3','rh_1','weight_g','soil_mv','moisture_pct'].some(k=>device[k]!=null)){
        const ts=Math.floor(typeof device.last_seen==='number'&&Number.isFinite(device.last_seen)?device.last_seen:Date.now()/1000)
        d.monReadings[ts]=device
      }
      const cur=pickCur(d.sessions,d.active)
      d.preds=cur?(await fb.get('predictions/'+cur,fb.q$key('&limitToLast=1')))||{}:{}
      d.events=cur?(await fb.get('events/'+cur,fb.q$key('&limitToLast=30')))||{}:{}
      d.loaded=true;d.err=null
      const now=Math.floor(Date.now()/1000),snap=build(d,now,{loaded:true,err:null,logout:onAuth,ro:readOnly})
      if(snap.active&&snap.M>0&&snap.M<=TG){
        if(d.finishSid!==snap.cur.id){d.finishSid=snap.cur.id;d.finishSince=now;d.holdCut=false}
        else if(d.finishSince==null)d.finishSince=now
        if(!readOnly&&!d.holdCut){
          d.holdCut=true
          d.commands={...(d.commands||{}),heater:false,ts:now}
          await Promise.all([fb.patch('commands/'+DEV,{heater:false,ts:now}),ev(snap.cur.id,'actuator_off',now,{actuator:'heater'})])
        }
        if(!readOnly&&(now-d.finishSince)>=FINISH_HOLD_SEC){
          const sid=snap.cur.id
          d.sessions[sid]={...d.sessions[sid],status:'done',end_time:now,next_weigh_at:null}
          d.active=null;d.finishSince=null;d.finishSid=null;d.holdCut=false
          await Promise.all([fb.patch('sessions/'+sid,{status:'done',end_time:now,next_weigh_at:null}),fb.del('active_session'),fb.patch('commands/'+DEV,{heater:false,fan:false,motor:false,ts:now}),ev(sid,'done',now)])
        }
      }else{
        if(!readOnly&&d.holdCut&&snap.active&&snap.mode==='auto'){
          d.holdCut=false
          d.commands={...(d.commands||{}),heater:true,ts:now}
          await Promise.all([fb.patch('commands/'+DEV,{heater:true,ts:now}),ev(snap.cur.id,'actuator_on',now,{actuator:'heater'})])
        }
        d.holdCut=false;d.finishSince=null;d.finishSid=snap.active?snap.cur.id:null
      }
    }catch(e){fail(e)}finally{busy=false;rebuild()}
  }
  const ev=(id,type,now,extra={})=>fb.put(`events/${id}/${now}_${Math.random().toString(36).slice(2,5)}`,{ts:now,type,...extra})
  async function act(type,arg){
    if(readOnly)return
    const c=S.cur,now=Math.floor(Date.now()/1000),run=c.st==='run'
    try{
      if(type==='mode'){const m=arg==='auto'?'automatic':'manual'
        const autoPatch=arg==='auto'?(run?{heater:true,fan:true,motor:true}:{heater:false,fan:false,motor:false}):{}
        d.commands={...(d.commands||{}),mode:m,...autoPatch,ts:now}
        if(run&&d.sessions?.[c.id])d.sessions[c.id]={...d.sessions[c.id],mode:m}
        rebuild()
        const ps=[fb.patch('commands/'+DEV,{mode:m,...autoPatch,ts:now})]
        if(run)ps.push(fb.patch('sessions/'+c.id,{mode:m}),ev(c.id,'mode_'+arg,now))
        await Promise.all(ps);d.err=null;return}
      if(type==='toggle'&&HEAD[arg]){const on=!S[arg]
        const extra=arg==='v'?{valve_ts:Math.max(now,(d.commands?.valve_ts||0)+1)}:{}
        d.commands={...(d.commands||{}),[HEAD[arg]]:on,...extra,ts:now}
        rebuild()
        const ps=[fb.patch('commands/'+DEV,{[HEAD[arg]]:on,...extra,ts:now})]
        if(run)ps.push(ev(c.id,on?'actuator_on':'actuator_off',now,{actuator:HEAD[arg]}))
        await Promise.all(ps);d.err=null;return}
      if(type==='valve'){const on=Boolean(arg)
        const vts=Math.max(now,(d.commands?.valve_ts||0)+1)
        d.commands={...(d.commands||{}),valve:on,valve_ts:vts,ts:now}
        rebuild()
        await fb.patch('commands/'+DEV,{valve:on,valve_ts:vts,ts:now});d.err=null;return}
      if(type==='watch_scale'){
        if(arg){if(!scaleTimer){pollScale();scaleTimer=setInterval(pollScale,1000)}}
        else if(scaleTimer){clearInterval(scaleTimer);scaleTimer=null}
        return}
      if(type==='drum_prep'){const on=Boolean(arg)
        d.commands={...(d.commands||{}),drum_prep:on,ts:now}
        rebuild()
        await fb.patch('commands/'+DEV,{drum_prep:on,ts:now});d.err=null;return}
      if(type==='tare'){
        const tts=Math.max(now,(d.commands?.tare_ts||0)+1)
        d.commands={...(d.commands||{}),tare:null,tare_ts:tts,ts:now}
        if(d.device)d.device={...d.device,weight_g:0}
        rebuild()
        await fb.patch('commands/'+DEV,{tare:null,tare_ts:tts,ts:now});d.err=null;return}
      if(type==='start'&&!run){
        const nid='S'+pad(1+Math.max(0,...sessionIds(d.sessions).map(i=>parseInt(i.slice(1),10)||0)))
        const sessObj={batch_id:arg.batch,status:'run',initial_weight_g:arg.w0,initial_moisture_pct:arg.m0,target_moisture_pct:14,target_weight_g:Math.round(targetW(arg.w0,arg.m0)*10)/10,end_weight_g:null,mode:'automatic',start_time:now,next_weigh_at:now+MAXGAP*60,...(arg.wk>0?{dry_source_g:arg.wk}:{})}
        const cmdPatch={mode:'automatic',heater:true,fan:true,motor:true,drum_prep:false,session_id:nid,ts:now}
        d.fin[nid]=false;d.sessions={...(d.sessions||{}),[nid]:sessObj};d.active=nid;d.readings[nid]=d.readings[nid]||{}
        d.commands={...(d.commands||{}),...cmdPatch}
        rebuild()
        await fb.put('sessions/'+nid,sessObj)
        await fb.put('active_session',nid)
        await Promise.all([fb.patch('commands/'+DEV,cmdPatch),ev(nid,'session_start',now),ev(nid,'actuator_on',now,{actuator:'motor'})])}
      if(type==='resume'&&!run){
        const rid=arg||pickCur(d.sessions,d.active)
        if(rid&&d.sessions?.[rid]&&d.sessions[rid].status==='pause'){
          const s=d.sessions[rid],m=s.mode==='manual'?'manual':'automatic'
          const pausedAt=typeof s.paused_at==='number'?s.paused_at:typeof s.end_time==='number'?s.end_time:now
          const prevIntervals=Array.isArray(s.paused_intervals)?s.paused_intervals:Object.values(s.paused_intervals||{})
          const pausedIntervals=now>pausedAt?[...prevIntervals,{from:pausedAt,to:now}]:prevIntervals
          const pausedSec=(typeof s.paused_sec==='number'?s.paused_sec:0)+Math.max(0,now-pausedAt)
          const cmdPatch={mode:m,...(m==='automatic'?{heater:true,fan:true,motor:true}:{motor:true}),session_id:rid,ts:now}
          d.fin[rid]=false;d.sessions[rid]={...s,status:'run',end_time:null,paused_at:null,paused_sec:pausedSec,paused_intervals:pausedIntervals,next_weigh_at:now+MAXGAP*60};d.active=rid
          d.commands={...(d.commands||{}),...cmdPatch}
          rebuild()
          await fb.patch('sessions/'+rid,{status:'run',end_time:null,paused_at:null,paused_sec:pausedSec,paused_intervals:pausedIntervals,next_weigh_at:now+MAXGAP*60})
          await fb.put('active_session',rid)
          await Promise.all([fb.patch('commands/'+DEV,cmdPatch),ev(rid,'session_resume',now),ev(rid,'actuator_on',now,{actuator:'motor'})])}}
      if(type==='pause'&&run){
        d.sessions[c.id]={...d.sessions[c.id],status:'pause',paused_at:now,end_time:now,next_weigh_at:null};d.active=null
        d.commands={...(d.commands||{}),heater:false,fan:false,motor:false,ts:now}
        rebuild()
        await fb.patch('sessions/'+c.id,{status:'pause',paused_at:now,end_time:now,next_weigh_at:null});await fb.del('active_session')
        await Promise.all([fb.patch('commands/'+DEV,{heater:false,fan:false,motor:false,ts:now}),ev(c.id,'session_pause',now)])}
      if(type==='stop_paused'&&!run&&arg&&d.sessions?.[arg]?.status==='pause'){
        d.sessions[arg]={...d.sessions[arg],status:'stop',end_time:d.sessions[arg].end_time||now,next_weigh_at:null}
        rebuild()
        await Promise.all([fb.patch('sessions/'+arg,{status:'stop',end_time:d.sessions[arg].end_time,next_weigh_at:null}),ev(arg,'session_stop',now)])}
      if(type==='stop'&&run){const ok=Boolean(arg?.done),ew=arg?.endW>0?Math.round(arg.endW*10)/10:null   // berat timbang sudah di batas berhenti: sesi selesai, dipakai training
        d.sessions[c.id]={...d.sessions[c.id],status:ok?'done':'stop',end_time:now,next_weigh_at:null,...(ew!=null?{end_weight_g:ew}:{})};d.active=null
        d.commands={...(d.commands||{}),heater:false,fan:false,motor:false,ts:now}
        rebuild()
        await fb.patch('sessions/'+c.id,{status:ok?'done':'stop',end_time:now,next_weigh_at:null,...(ew!=null?{end_weight_g:ew}:{})});await fb.del('active_session')
        await Promise.all([fb.patch('commands/'+DEV,{heater:false,fan:false,motor:false,ts:now}),ev(c.id,ok?'done':'session_stop',now)])}
      if(type==='set_end_weight'&&arg?.id&&d.sessions?.[arg.id]){
        const ew=arg.w!=null&&Number.isFinite(Number(arg.w))&&Number(arg.w)>0?Math.round(Number(arg.w)*10)/10:null
        d.sessions[arg.id]={...d.sessions[arg.id],end_weight_g:ew};rebuild()
        await (ew!=null?fb.patch('sessions/'+arg.id,{end_weight_g:ew}):fb.del('sessions/'+arg.id+'/end_weight_g'))
        d.err=null;return}
      if(type==='weigh'&&d.sessions?.[c.id]){
        const w=weighOn(d.sessions[c.id],arg);rebuild()
        if(w){const p='sessions/'+c.id+'/'+w.p;await(w.m==='del'?fb.del(p):fb[w.m](p,w.v))}
        // Dibaca skrip kalender (notifikasi/kalender_timbang.gs) untuk membuat pengingat timbang.
        if(c.st==='run')await fb.patch('sessions/'+c.id,{next_weigh_at:nextOf(S.cur).at!=null?Math.round(nextOf(S.cur).at):null})}
      if(type==='toggle_session'&&arg&&d.sessions?.[arg]&&d.sessions[arg].status!=='run'){
        const next=!d.sessions[arg].disabled
        d.sessions[arg]={...d.sessions[arg],disabled:next};rebuild()
        await fb.patch('sessions/'+arg,{disabled:next})
        d.err=null;return}
      if(type==='del_session'&&arg&&d.sessions?.[arg]&&d.sessions[arg].status!=='run'){
        delete d.sessions[arg];delete d.readings[arg];delete d.fin[arg]
        if(d.active===arg)d.active=null
        rebuild()
        await Promise.all([fb.del('sessions/'+arg),fb.del('readings/'+arg).catch(()=>{}),fb.del('events/'+arg).catch(()=>{}),fb.del('predictions/'+arg).catch(()=>{})])
        d.err=null;return}
      if(type==='clear_live'){
        delete d.readings.LIVE;delete d.readings.monitor;delete d.readings._raw;d.monReadings={};rebuild()
        await Promise.all([fb.del('readings/LIVE'),fb.del('readings/monitor').catch(()=>{})])
        d.err=null;return}
      if(type==='clear_events'){
        const eid=run?c.id:pickCur(d.sessions,d.active)
        d.events={};rebuild()
        await Promise.all([...(eid?[fb.del('events/'+eid).catch(()=>{})]:[]),fb.del('events/LIVE').catch(()=>{})])
        d.err=null;return}
      if(type==='clear'&&!run){
        const ids=Object.keys(d.sessions||{})
        d.sessions={};d.active=null;for(const id of ids)delete d.readings[id]
        d.fin={};d.preds={};d.events={};rebuild()
        await Promise.all([fb.del('active_session'),...ids.map(id=>fb.del('sessions/'+id)),fb.del('events'),
          fb.patch('commands/'+DEV,{heater:false,fan:false,motor:false,session_id:null,ts:now}),
          fb.del('predictions'),...ids.map(id=>fb.del('readings/'+id))])
        d.err=null;return}
      d.err=null
    }catch(e){fail(e)}
    await load()
  }
  return{get:()=>S,act,load,start(){dead=false;load();timer=setInterval(load,15000)},stop(){dead=true;clearInterval(timer);clearInterval(scaleTimer);scaleTimer=null}}
}
