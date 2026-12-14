import {weighOn} from './weigh'
// Simulasi pengering + sesi. Murni logika; nanti diganti data ESP32/Firebase.
export const Me=8,TG=14,LIM=60
export const pad=n=>String(n).padStart(2,'0')
export const hm=m=>pad(Math.floor(m/60))+':'+pad(m%60)
export const targetW=(w0,m0)=>w0*(1-m0/100)/(1-TG/100)   // berat_target = berat_awal x (1-KA_awal)/(1-0,14)
export const rec=S=>Math.min(55,Math.round(42+(S.M-TG)*1.45))
export const kr=S=>S.h?0.004*(S.T/52)**2*(S.d?1:.6)*(S.f?1:.7):0.0004*(S.d?1:.6)
export const weight=S=>S.live&&S.lastW!=null?S.lastW:S.wd/(1-S.M/100)
export const progress=S=>Math.max(0,Math.min(100,(S.m0-S.M)/(S.m0-TG)*100))
export const remaining=S=>{const k=kr(S);return S.active&&S.h&&k>.002?Math.log((S.M-Me)/(TG-Me))/k:null}
export const sensors=S=>{const r=20+(S.M-TG)*3.3;return{T:[S.T+.6,S.T+.1,S.T-.6],R:[r,r+2,r+3]}}
// Mode langsung: prediksi dan rekomendasi berasal dari database (ditulis skrip ML), bukan dihitung di sini.
export const remOf=S=>S.live?(S.active&&S.pred.fresh?S.pred.r:null):remaining(S)
export const recOf=S=>S.live?(S.pred.fresh?S.pred.rec:null):rec(S)
export const predWOf=S=>S.live?(S.pred.fresh?S.pred.w:null):(S.w0>0?targetW(S.w0,S.m0):null)
export const kOf=(S,r)=>S.live?(r>0&&S.M>TG?Math.log((S.M-Me)/(TG-Me))/r:0):kr(S)   // laju yang membuat kurva proyeksi tepat sampai 14% pada waktu prediksi
export const hist=(S,fn)=>S.H.map(p=>[p.t,fn(p)])
export const isStale=S=>S.age>45
export function alertOf(S){
  if(S.err)return{lv:'bad',k:S.err==='denied'?'a.den':'a.net'}
  if(isStale(S))return{lv:'bad',k:'a.off'}
  if(S.ov)return{lv:'bad',k:'a.over',p:{T:S.T}}
  if(S.bad&&S.active&&!S.live)return{lv:'warn',k:'a.bad'}
  if(S.bad1&&S.active&&!S.live)return{lv:'warn',k:'a.bad1'}
  if(S.bad2&&S.active&&!S.live)return{lv:'warn',k:'a.bad2'}
  if(S.paused)return{lv:'warn',k:'a.pause'}
  if(S.stopped)return{lv:'warn',k:'a.stop'}
  if(S.done)return{lv:'ok',k:'a.done'}
  if(S.active&&S.finishIn!=null)return{lv:'ok',k:'a.finWait',p:{m:Math.floor(S.finishIn/60),s:S.finishIn%60}}
  return{lv:'',k:'a.none'}
}
function log(S,k,p={}){S.log.unshift({id:S.n++,t:hm(S.t),k,p});S.log=S.log.slice(0,30)}
function end(S,st){const c=S.cur;S.active=false;S.h=S.f=S.d=false;c.st=st;c.tEnd=S.t;c.trainable=st==='done';c.end=new Date()}
export function step(S){
  if(!S.active)return
  const tg=S.h?(S.mode==='auto'?rec(S):55)+(S.f?0:8):30
  S.T+=(tg-S.T)*.25
  if(S.T>=LIM&&S.h){S.h=false;S.ov=true;log(S,'l.cut',{T:S.T})}
  if(S.ov&&S.T<55){S.ov=false;if(S.mode==='auto'){S.h=true;log(S,'l.safe')}}
  S.M=Me+(S.M-Me)*Math.exp(-kr(S));S.t++
  const reached=S.M<=TG
  if(reached){
    if(!S.hold)S.h=false   // heater dimatikan selama proses pemerataan
    S.hold=(S.hold||0)+1;S.finishIn=Math.max(0,(2-S.hold)*60)
  }else{
    if(S.hold>0&&S.mode==='auto'&&!S.ov)S.h=true   // bila kadar air naik lagi, heater menyala lagi
    S.hold=0;S.finishIn=null
  }
  const fin=reached&&S.hold>=2   // sesi selesai setelah kadar air <= 14% bertahan 2 menit agar merata
  if(fin){S.M=TG;S.done=true;S.finishIn=null;log(S,'l.tg')}
  if(S.t%3===0||fin){const s=sensors(S);S.H.push({t:S.t,T:s.T,R:s.R,h:(s.R[0]+s.R[1]+s.R[2])/3,w:weight(S),m:S.M})}
  if(fin)end(S,'done')
}
function begin(S,{batch,m0,w0,wk}){
  const c={id:'S'+pad(S.ss.length+1),batch,m0,w0,wd:w0*(1-m0/100),wt:targetW(w0,m0),we:null,st:'run',start:new Date(),t0:Date.now()/1000,end:null,tEnd:null,trainable:null,H:[],weighings:{},notes:{},wk:wk??null}
  S.ss.push(c)
  Object.assign(S,{cur:c,H:c.H,t:0,M:m0,m0,w0,wd:w0*(1-m0/100),T:30,mode:'auto',h:true,f:true,d:true,v:false,ov:false,done:false,paused:false,stopped:false,active:true})
  log(S,'l.sess',{id:c.id,b:batch,m:m0})
}
export function create(){
  const S={ss:[],log:[],n:0,off:false,bad:false,bad1:false,bad2:false,age:0,simM:Math.round((24+Math.random()*5)*10)/10,
    cur:null,active:false,M:0,m0:0,w0:0,wd:0,t:0,T:30,mode:'auto',h:false,f:false,d:false,v:false,ov:false,done:false,paused:false,stopped:false,H:[]}
  // Tidak memulai sesi otomatis; pengguna harus klik "Mulai sesi baru" terlebih dahulu.
  return S
}
export function act(S,type,arg){
  if(type==='mode'){if(S.mode===arg)return;S.mode=arg;if(arg==='auto'&&S.active&&!S.ov)S.h=S.f=S.d=true;log(S,arg==='auto'?'l.am':'l.mm')}
  if(type==='toggle'){S[arg]=!S[arg];log(S,S[arg]?'l.on':'l.off',{a:'act.'+arg})}
  if(type==='valve'){const on=Boolean(arg);if(S.v!==on){S.v=on;log(S,on?'l.on':'l.off',{a:'act.v'})}}
  if(type==='drum_prep'){if(!S.active&&S.mode==='auto')S.d=Boolean(arg);return}
  if(type==='tare'||type==='watch_scale'){return}
  if(type==='conn'){S.off=!S.off;log(S,S.off?'l.co':'l.cn')}
  if(type==='sensor'){S.bad=!S.bad;log(S,S.bad?'l.sb':'l.sg')}
  if(type==='sensor1'){S.bad1=!S.bad1;log(S,S.bad1?'l.sb1':'l.sg1')}
  if(type==='sensor2'){S.bad2=!S.bad2;log(S,S.bad2?'l.sb2':'l.sg2')}
  if(type==='over'&&S.active){S.T=68;log(S,'l.ot')}
  if(type==='start'&&!S.active)begin(S,arg)
  if(type==='resume'&&!S.active){
    const rc=(arg&&S.ss.find(s=>s.id===arg&&s.st==='pause'))||[...S.ss].reverse().find(s=>s.st==='pause')
    if(rc){const resumeT=rc.tEnd??(rc.H.length?rc.H[rc.H.length-1].t:S.t);rc.st='run';rc.end=null;rc.tEnd=null;rc.trainable=null;Object.assign(S,{cur:rc,H:rc.H,t:resumeT,M:rc.H.length?rc.H[rc.H.length-1].m:rc.m0,m0:rc.m0,w0:rc.w0,wd:rc.wd,mode:'auto',h:true,f:true,d:true,ov:false,done:false,paused:false,stopped:false,active:true});log(S,'l.res',{id:rc.id})}
  }
  if(type==='pause'&&S.active){S.paused=true;S.stopped=false;S.done=false;end(S,'pause');log(S,'l.pause',{id:S.cur.id})}
  if(type==='stop_paused'&&!S.active&&arg){const sc=S.ss.find(s=>s.id===arg&&s.st==='pause');if(sc){sc.st='stop';sc.trainable=false;S.paused=false;S.stopped=true;log(S,'l.stop',{id:sc.id})}}
  if(type==='stop'&&S.active){const ok=arg?.done;if(arg?.endW>0)S.cur.we=Math.round(arg.endW*10)/10;S.paused=false;S.stopped=!ok;S.done=!!ok;end(S,ok?'done':'stop');log(S,ok?'l.tg':'l.stop',{id:S.cur.id})}
  if(type==='set_end_weight'&&arg?.id){const sc=S.ss.find(s=>s.id===arg.id);if(sc)sc.we=arg.w>0?Math.round(arg.w*10)/10:null}
  if(type==='weigh'&&S.cur)weighOn(S.cur,arg)
  if(type==='toggle_session'&&arg){const sc=S.ss.find(s=>s.id===arg&&s.st!=='run');if(sc)sc.disabled=!sc.disabled}
  if(type==='del_session'&&arg){S.ss=S.ss.filter(s=>s.id!==arg);if(S.cur?.id===arg){const n=S.ss[S.ss.length-1]||null;Object.assign(S,{cur:n,H:n?n.H:[],done:n?.st==='done',stopped:n?.st==='stop'})}}
  if(type==='clear_live'&&!S.active)Object.assign(S,{H:[],t:0})
  if(type==='clear_events')S.log=[]
  if(type==='clear'&&!S.active)Object.assign(S,{ss:[],log:[],n:0,cur:null,H:[],M:0,m0:0,w0:0,wd:0,t:0,done:false,paused:false,stopped:false})
  if(type==='reset')Object.assign(S,create())
}
