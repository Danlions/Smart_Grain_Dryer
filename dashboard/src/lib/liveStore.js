// Penyimpan data langsung dari Firebase: ambil berkala (tiap 3 detik, sama dengan interval kirim ESP32), tulis aksi pengguna.
// Terpisah dari React agar bisa diuji; hooks/useDryerLive.js hanya membungkusnya.
import * as fb from './firebase'
import {build,pickCur,sessionIds} from './live'
import {pad,targetW} from './sim'
export const DEV='esp32_1'
const HEAD={h:'heater',f:'fan',d:'motor'}
export function createLive({onAuth,onChange}){
  const d={readings:{},fin:{},loaded:false,err:null}
  let S=build({},Date.now()/1000,{loaded:false}),busy=false,timer=null,dead=false
  const rebuild=()=>{S=build(d,Date.now()/1000,{loaded:d.loaded,err:d.err,logout:onAuth});if(!dead&&onChange)onChange()}
  const fail=e=>{if(e.message==='AUTH'){dead=true;clearInterval(timer);onAuth&&onAuth()}else d.err=e.message==='DENIED'?'denied':'net'}
  async function load(){
    if(busy)return;busy=true
    try{
      const[sessions,active,device,commands]=await Promise.all([fb.get('sessions'),fb.get('active_session'),fb.get('device_status/'+DEV),fb.get('commands/'+DEV)])
      Object.assign(d,{sessions:sessions||{},active,device,commands})
      for(const id of Object.keys(d.sessions)){
        const run=(d.sessions[id]||{}).status==='run',rd=d.readings[id]
        if(!rd||(!run&&!d.fin[id])){d.readings[id]=(await fb.get('readings/'+id))||{};d.fin[id]=!run}   // sesi baru atau baru selesai: ambil lengkap sekali
        else if(run){const ks=Object.keys(rd).sort(),last=ks[ks.length-1]   // sesi berjalan: hanya yang lebih baru dari yang sudah ada
          Object.assign(rd,(await fb.get('readings/'+id,last?fb.q$key(fb.qStart(last)):''))||{})}}
      const cur=pickCur(d.sessions,d.active)
      d.preds=cur?(await fb.get('predictions/'+cur,fb.q$key('&limitToLast=1')))||{}:{}
      d.events=cur?(await fb.get('events/'+cur,fb.q$key('&limitToLast=30')))||{}:{}
      d.loaded=true;d.err=null
    }catch(e){fail(e)}finally{busy=false;rebuild()}
  }
  const ev=(id,type,now,extra={})=>fb.put(`events/${id}/${now}_${Math.random().toString(36).slice(2,5)}`,{ts:now,type,...extra})
  async function act(type,arg){
    const c=S.cur,now=Math.floor(Date.now()/1000),run=c.st==='run'
    try{
      if(type==='mode'&&run){const m=arg==='auto'?'automatic':'manual'
        await Promise.all([fb.patch('commands/'+DEV,{mode:m,ts:now}),fb.patch('sessions/'+c.id,{mode:m}),ev(c.id,'mode_'+arg,now)])}
      if(type==='toggle'&&run&&HEAD[arg]){const on=!S[arg]
        await Promise.all([fb.patch('commands/'+DEV,{[HEAD[arg]]:on,ts:now}),ev(c.id,on?'actuator_on':'actuator_off',now,{actuator:HEAD[arg]})])}
      if(type==='start'&&!run){
        const nid='S'+pad(1+Math.max(0,...sessionIds(d.sessions).map(i=>parseInt(i.slice(1),10)||0)))
        await fb.put('sessions/'+nid,{batch_id:arg.batch,status:'run',initial_weight_g:arg.w0,initial_moisture_pct:arg.m0,target_moisture_pct:14,target_weight_g:Math.round(targetW(arg.w0,arg.m0)*10)/10,mode:'automatic',start_time:now})
        await fb.put('active_session',nid)
        await Promise.all([fb.patch('commands/'+DEV,{mode:'automatic',session_id:nid,ts:now}),ev(nid,'session_start',now)])}
      if(type==='stop'&&run){
        await fb.patch('sessions/'+c.id,{status:'stop',end_time:now});await fb.del('active_session')
        await Promise.all([fb.patch('commands/'+DEV,{heater:false,fan:false,motor:false,ts:now}),ev(c.id,'session_stop',now)])}
      d.err=null
    }catch(e){fail(e)}
    await load()
  }
  return{get:()=>S,act,load,start(){dead=false;load();timer=setInterval(load,3000)},stop(){dead=true;clearInterval(timer)}}
}
