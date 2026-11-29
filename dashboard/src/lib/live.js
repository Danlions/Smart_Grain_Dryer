// Mengubah data Firebase (skema: docs/data_dictionary.md) menjadi objek S yang dipakai seluruh tampilan.
// Murni logika tanpa efek samping. Waktu (now) selalu dikirim dari luar, dalam detik epoch.
import {LIM,TG,hm,targetW} from './sim'
const nm=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi?v:null   // nilai di luar rentang valid dianggap tidak valid
const num=v=>typeof v==='number'&&Number.isFinite(v)?v:null
const avg=a=>{const v=a.filter(x=>x!=null);return v.length?v.reduce((s,x)=>s+x,0)/v.length:null}
export const NONE=9999   // umur data bila ESP32 belum pernah mengirim apa pun
const ST={run:'run',done:'done',stop:'stop'}
const ACT={heater:'h',fan:'f',motor:'d'}
export const sessionIds=s=>Object.keys(s||{}).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}))
export const pickCur=(sess,active)=>{const ids=sessionIds(sess);return sess&&active&&sess[active]?active:ids[ids.length-1]||null}

export function pointsOf(raw,c){
  return Object.keys(raw||{}).filter(k=>Number.isFinite(Number(k))).sort((a,b)=>a-b).map(k=>{
    const r=raw[k]||{},ts=Number(k)
    const T=[1,2,3].map(i=>nm(r['temp_'+i],0,100)),R=[1,2,3].map(i=>nm(r['rh_'+i],0,100)),w=nm(r.weight_g,0,1e6)
    // kadar air dari berat: m = 1 - massa_kering / berat_sekarang (massa kering = berat_awal x (1 - KA_awal))
    const m=w&&c.wd?Math.max(0,Math.min(100,(1-c.wd/w)*100)):null
    return{ts,t:Math.max(0,(ts-c.t0)/60),T,R,h:avg(R),w,m,ok:(r.sensor_status??'OK')==='OK',hOn:Boolean(r.heater_on),fOn:Boolean(r.fan_on),dOn:Boolean(r.motor_on),rpm:num(r.rpm)}})
}

function sessionOf(id,s,raw,now){
  s=s||{}
  const m0=num(s.initial_moisture_pct)||0,w0=num(s.initial_weight_g)||0,first=Object.keys(raw||{}).map(Number).filter(Number.isFinite).sort((a,b)=>a-b)[0]
  const t0=num(s.start_time)??first??now,st=ST[s.status]||'stop',endTs=num(s.end_time)
  const c={id,batch:s.batch_id||'—',m0,w0,wd:w0*(1-m0/100),wt:num(s.target_weight_g)??(w0&&m0?targetW(w0,m0):0),st,t0,start:new Date(t0*1000),end:endTs?new Date(endTs*1000):null,mode:s.mode==='manual'?'manual':'auto'}
  c.H=pointsOf(raw,c)
  c.tEnd=st==='run'?null:endTs?Math.max(0,(endTs-t0)/60):c.H.length?c.H[c.H.length-1].t:0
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
  else if(e.type==='session_stop'){k='l.stop';p={id:c.id}}
  return{id:key,ts:ts||0,t,k,p}}

const NO_SESSION={id:'—',batch:'—',m0:0,w0:0,wd:0,wt:0,st:'none',H:[],tEnd:0,trainable:null,end:null,mode:'auto'}

export function build(db,now,o={}){
  const sess=db.sessions||{},curId=pickCur(sess,db.active)
  const ss=sessionIds(sess).map(id=>sessionOf(id,sess[id],(db.readings||{})[id],now))
  const c=ss.find(x=>x.id===curId)||{...NO_SESSION,t0:now,start:new Date(now*1000)}
  const last=c.H[c.H.length-1]||null,dev=db.device||{},run=c.st==='run'
  const seen=Math.max(last?last.ts:0,num(dev.last_seen)||0)
  const age=o.loaded===false?0:seen?Math.max(0,Math.round(now-seen)):NONE
  const tv=last?last.T.filter(x=>x!=null):[]
  const bad=last?!last.ok||last.T.some(x=>x==null)||last.R.some(x=>x==null):false
  // prediksi hanya dianggap baru bila dihitung dari pembacaan terkini dan data masih mengalir; jangan tampilkan prediksi lama seolah baru
  const pk=Object.keys(db.preds||{}).sort().pop(),p=pk?db.preds[pk]:null,pts=p?(num(p.based_on_reading_ts)??Number(pk)):null
  const fresh=Boolean(run&&p&&Number.isFinite(pts)&&last&&last.ts-pts<=20&&age<=9)
  const pred={fresh,r:fresh?num(p.remaining_time_min):null,rec:fresh?num(p.recommended_temp_c):null}
  const log=Object.entries(db.events||{}).filter(([,e])=>e).map(([k,e])=>eventOf(k,e,c)).sort((a,b)=>b.ts-a.ts||b.id.localeCompare(a.id)).slice(0,30)
  return{live:true,ss,cur:c,H:c.H,active:run,done:c.st==='done',stopped:c.st==='stop',
    t:last?last.t:0,M:last&&last.m!=null?last.m:c.m0,m0:c.m0,w0:c.w0,wd:c.wd,T:avg(tv)??0,mode:c.mode,
    h:run&&last?last.hOn:false,f:run&&last?last.fOn:false,d:run&&last?last.dOn:false,rpm:run&&last?last.rpm||0:0,
    ov:tv.length>0&&Math.max(...tv)>=LIM,bad,off:age>9,age,sT:last?last.T:[null,null,null],sR:last?last.R:[null,null,null],
    lastW:num(dev.weight_g)??(run&&last?last.w:null),lastM:nm(dev.moisture_pct,0,100),pred,log,err:o.err||null,logout:o.logout}
}
