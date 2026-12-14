// Mengubah data Firebase (skema: docs/data_dictionary.md) menjadi objek S yang dipakai seluruh tampilan.
// Murni logika tanpa efek samping. Waktu (now) selalu dikirim dari luar, dalam detik epoch.
import {LIM,TG,hm,targetW} from './sim'
import {predictSession} from './mlPredict'
const nm=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi?v:null   // nilai di luar rentang valid dianggap tidak valid
const num=v=>typeof v==='number'&&Number.isFinite(v)?v:null
const avg=a=>{const v=a.filter(x=>x!=null);return v.length?v.reduce((s,x)=>s+x,0)/v.length:null}
export const NONE=9999   // umur data bila ESP32 belum pernah mengirim apa pun
const ST={run:'run',pause:'pause',done:'done',stop:'stop'}
const ACT={heater:'h',fan:'f',motor:'d',valve:'v'}
export const sessionIds=s=>Object.keys(s||{}).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}))
export const pickCur=(sess,active)=>{const ids=sessionIds(sess);return sess&&active&&sess[active]?active:ids[ids.length-1]||null}

function activeElapsedSec(ts,c){
  const t0=c.t0||ts,ivs=c.pausedIntervals,pa=c.pausedAt
  const effTs=pa!=null&&ts>pa?pa:ts
  if(!Array.isArray(ivs)||!ivs.length)return Math.max(0,effTs-t0-(c.pausedSec||0))
  let paused=0
  for(const iv of ivs){
    const a=Number(iv?.from),b=Number(iv?.to)
    if(Number.isFinite(a)&&Number.isFinite(b)&&b>a&&effTs>a)paused+=Math.min(effTs,b)-a
  }
  return Math.max(0,effTs-t0-paused)
}

export function pointsOf(raw,c){
  return Object.keys(raw||{}).filter(k=>Number.isFinite(Number(k))).sort((a,b)=>a-b).map(k=>{
    const r=raw[k]||{},ts=Number(k)
    const T=[1,2,3].map(i=>nm(r['temp_'+i],0,100)),R=[1,2,3].map(i=>nm(r['rh_'+i],0,100)),w=nm(r.weight_g,0,1e6)
    // kadar air: pakai moisture_pct langsung jika ada, atau hitung dari berat
    const m=nm(r.moisture_pct,0,100)??(w&&c.wd?Math.max(0,Math.min(100,(1-c.wd/w)*100)):null)
    return{ts,t:activeElapsedSec(ts,c)/60,T,R,h:avg(R),w,m,soilMv:num(r.soil_mv),ok:(r.sensor_status??'OK')==='OK',hOn:Boolean(r.heater_on),fOn:Boolean(r.fan_on),dOn:Boolean(r.motor_on),rpm:num(r.rpm)}})
}

function sessionOf(id,s,raw,now){
  s=s||{}
  const m0=num(s.initial_moisture_pct)||0,w0=num(s.initial_weight_g)||0,first=Object.keys(raw||{}).map(Number).filter(Number.isFinite).sort((a,b)=>a-b)[0]
  const t0=num(s.start_time)??first??now,st=ST[s.status]||'stop',endTs=num(s.end_time)
  const pausedIntervals=Array.isArray(s.paused_intervals)?s.paused_intervals:Object.values(s.paused_intervals||{})
  const pausedAt=st==='pause'?(num(s.paused_at)??endTs):null,pausedSec=num(s.paused_sec)||0
  const c={id,batch:s.batch_id||'—',m0,w0,wd:w0*(1-m0/100),wt:num(s.target_weight_g)??(w0&&m0?targetW(w0,m0):null),we:num(s.end_weight_g),st,t0,pausedIntervals,pausedAt,pausedSec,start:new Date(t0*1000),end:endTs?new Date(endTs*1000):null,mode:s.mode==='manual'?'manual':'auto',disabled:Boolean(s.disabled),raw:raw||{}}
  c.H=pointsOf(raw,c)
  c.weighings=s.weighings||{};c.notes=s.notes||{};c.wk=num(s.dry_source_g)
  c.tEnd=st==='run'?null:endTs?activeElapsedSec(endTs,c)/60:c.H.length?c.H[c.H.length-1].t:0
  c.trainable=st==='done'?true:st==='stop'?false:null   // hanya sesi selesai yang dipakai untuk training
  return c}

function eventOf(key,e,c){
  const ts=num(e.ts),t=ts!=null?hm(Math.max(0,Math.floor((ts-c.t0)/60))):''
  let k='l.msg',p={m:e.message||e.type||''}
  const fixed={done:'l.tg',connection_lost:'l.co',connection_restored:'l.cn',mode_auto:'l.am',mode_manual:'l.mm'}[e.type]
  if(fixed){k=fixed;p={}}
  else if(e.type==='overheat'&&num(e.temp_c)!=null){k='l.cut';p={T:e.temp_c}}
  else if((e.type==='actuator_on'||e.type==='actuator_off')&&ACT[e.actuator]){k=e.type==='actuator_on'?'l.on':'l.off';p={a:'act.'+ACT[e.actuator]}}
  else if(e.type==='session_start'){k='l.sess';p={id:c.id,b:c.batch,m:c.m0}}
  else if(e.type==='session_pause'){k='l.pause';p={id:c.id}}
  else if(e.type==='session_stop'){k='l.stop';p={id:c.id}}
  else if(e.type==='session_resume'){k='l.res';p={id:c.id}}
  return{id:key,ts:ts||0,t,k,p}}

const NO_SESSION={id:'—',batch:'—',m0:0,w0:0,wd:0,wt:null,we:null,st:'none',H:[],tEnd:0,trainable:null,end:null,mode:'auto'}

function pickMonRaw(db){
  const sess=db.sessions||{},rd=db.readings||{}
  const extra=Object.keys(rd).filter(k=>!sess[k]&&rd[k]&&Object.keys(rd[k]).some(t=>Number.isFinite(Number(t))))
  if(extra.length){const out={};extra.forEach(k=>Object.assign(out,rd[k]));return out}
  return db.monReadings||{}
}

export function build(db,now,o={}){
  const sess=db.sessions||{}
  const ss=sessionIds(sess).map(id=>sessionOf(id,sess[id],(db.readings||{})[id],now))
  const runSess=ss.find(x=>x.id===db.active&&x.st==='run')||ss.find(x=>x.st==='run')||null
  const dev=db.device||{},run=Boolean(runSess),monRaw=pickMonRaw(db)
  let c,H
  if(run){
    c=runSess;H=c.H
  }else{
    const monKeys=Object.keys(monRaw).map(Number).filter(Number.isFinite).sort((a,b)=>a-b)
    const m0Live=nm(dev.moisture_pct,0,100)??0,w0Live=num(dev.weight_g)??0
    H=monKeys.length?pointsOf(monRaw,{t0:monKeys[0],wd:w0Live*(1-m0Live/100)}):[]
    const liveM0=H[0]?.m??m0Live
    c={...NO_SESSION,id:'LIVE',batch:'LIVE',st:'live',m0:liveM0,w0:w0Live,wd:w0Live*(1-liveM0/100),wt:0,t0:monKeys[0]??now,start:new Date((monKeys[0]??now)*1000),H,raw:monRaw}
  }
  const last=H[H.length-1]||null
  const seen=Math.max(last?last.ts:0,num(dev.last_seen)||0)
  const age=o.loaded===false?0:seen?Math.max(0,Math.round(now-seen)):NONE
  const devT=[1,2,3].map(i=>nm(dev['temp_'+i],0,100)),devR=[1,2,3].map(i=>nm(dev['rh_'+i],0,100))
  const sT=last?last.T:devT,sR=last?last.R:devR
  const tv=sT.filter(x=>x!=null)
  const bad=last?!last.ok||sT.some(x=>x==null)||sR.some(x=>x==null):false
  // prediksi hanya dianggap baru bila dihitung dari pembacaan terkini dan data masih mengalir; jangan tampilkan prediksi lama seolah baru
  // Model ML dihitung langsung di sini (mlPredict.js, hasil sama dengan ml/infer.py), jadi tidak perlu menjalankan skrip apa pun.
  // predictions/{sesi} dari infer.py hanya dipakai bila model lokal tidak bisa menghitung (berat/kadar air awal kosong atau sensor kosong).
  const loc=run?predictSession(c.raw,c.t0,c.w0,c.m0):null
  const pk=Object.keys(db.preds||{}).sort().pop(),p=loc||(pk?db.preds[pk]:null),pts=p?(num(p.based_on_reading_ts)??Number(pk)):null
  const fresh=Boolean(run&&p&&Number.isFinite(pts)&&last&&last.ts-pts<=60&&age<=45)
    const pw=fresh?(num(p.predicted_final_weight_g)??num(p.final_weight_g)??num(p.predicted_weight_g)??num(p.est_weight_g)??num(p.weight_g)??(num(p.est_moisture_pct)!=null&&c.wd>0?c.wd/(1-num(p.est_moisture_pct)/100):null)):null
  const pred={fresh,r:fresh?num(p.remaining_time_min):null,rec:fresh?num(p.recommended_temp_c):null,w:pw}
  const log=Object.entries(db.events||{}).filter(([,e])=>e).map(([k,e])=>eventOf(k,e,c)).sort((a,b)=>b.ts-a.ts||b.id.localeCompare(a.id)).slice(0,30)
  const liveM=(last&&last.m!=null?last.m:null)??nm(dev.moisture_pct,0,100)??c.m0
  const cmd=db.commands||{},cmdTs=num(cmd.ts)||0,lastTs=last?last.ts:0,useCmd=!run||cmdTs>=lastTs
  const liveMode=cmd.mode?(cmd.mode==='manual'?'manual':'auto'):c.mode
  const liveH=useCmd&&cmd.heater!=null?Boolean(cmd.heater):(last?last.hOn:Boolean(dev.heater_on))
  const liveF=useCmd&&cmd.fan!=null?Boolean(cmd.fan):(last?last.fOn:Boolean(dev.fan_on))
  const liveD=useCmd&&cmd.motor!=null?Boolean(cmd.motor):(last?last.dOn:Boolean(dev.motor_on))
  const liveV=Boolean(cmd.valve)
  const finishUntil=run&&db.finishSince!=null&&liveM>0&&liveM<=TG?db.finishSince+120:null
  const finishIn=finishUntil!=null?Math.max(0,Math.round(finishUntil-now)):null
  const paused=!run&&ss.some(x=>x.st==='pause')
  const lastSess=ss[ss.length-1]||null
  const done=!run&&Boolean(lastSess&&lastSess.st==='done'&&lastSess.end&&(now-lastSess.end.getTime()/1000)<=600)
  return{live:true,ss,cur:c,H,active:run,done,doneId:done?lastSess.id:null,paused,stopped:false,finishIn,finishUntil,
    t:last?last.t:0,M:liveM,m0:c.m0||liveM,w0:c.w0||(num(dev.weight_g)||0),wd:c.wd,T:avg(tv)??0,mode:liveMode,
    h:liveH,f:liveF,d:liveD,v:liveV,rpm:(last?last.rpm:null)??num(dev.rpm)??0,
    ov:tv.length>0&&Math.max(...tv)>=LIM,bad,off:age>45,age,sT,sR,
    lastW:null/* realtime weight dimatikan: num(dev.weight_g)??(last?last.w:null) */,scaleW:num(dev.weight_g)!=null?Math.max(0,num(dev.weight_g)):null,lastM:nm(dev.moisture_pct,0,100)??(last?last.m:null),soilMv:(last?last.soilMv:null)??num(dev.soil_mv),liveRaw:monRaw,hasLive:Object.keys(monRaw).length>0,pred,log,err:o.err||null,logout:o.logout,ro:Boolean(o.ro)}
}
