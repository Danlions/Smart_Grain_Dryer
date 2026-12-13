// CSV per sesi, gabungan semua sesi, log timbang, dan raw live. Pemisah kolom ";" + "sep=;" dan desimal "," agar Excel (locale Indonesia) membaca desimal seperti 33,3 dengan benar.
import {calc} from './weigh'
const f=(v,d)=>v==null?'':Number(v.toFixed(d))   // sensor tidak valid = sel kosong
const pad=n=>String(n).padStart(2,'0')
const fmtTime=s=>{if(s==null||!Number.isFinite(Number(s)))return'';const d=new Date(Number(s)*1000);return`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`}
const cell=v=>{if(v==null)return'';if(typeof v==='number')return Number.isFinite(v)?String(v).replace('.',','):'';const s=String(v);return/[;"\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}
const row=a=>a.map(cell).join(';')
const SKIP_COLS=new Set(['soil_pct','moisture_pct'])
const PREF_COLS=['temp_1','temp_2','temp_3','rh_1','rh_2','rh_3','soil_mv','weight_g','rpm','heater_on','fan_on','motor_on','sensor_status']
const HEAD=row(['session_id','batch','berat_awal_g','berat_akhir_g','start_time','waktu_detik','suhu_1_c','suhu_2_c','suhu_3_c','rh_rata_pct','berat_g','sisa_waktu_detik'])
const rowsOf=c=>c.H.map(p=>row([c.id,c.batch,c.w0>0?c.w0:'',c.we>0?c.we:'',fmtTime(c.t0),Math.round(p.t*60),...p.T.map(v=>f(v,1)),f(p.h,1),f(p.w,1),c.st==='done'?Math.max(0,Math.round((c.tEnd-p.t)*60)):'']))
const rawEntries=raw=>Object.entries(raw||{}).filter(([k,v])=>Number.isFinite(Number(k))&&v&&typeof v==='object').sort((a,b)=>Number(a[0])-Number(b[0]))
const rawCols=list=>{const seen=new Set();list.forEach(entries=>entries.forEach(([,v])=>Object.keys(v).forEach(k=>{if(!SKIP_COLS.has(k))seen.add(k)})));const rest=[...seen].filter(k=>!PREF_COLS.includes(k)).sort();return[...PREF_COLS.filter(k=>seen.has(k)),...rest]}
const activeSec=(ts,c)=>{const t0=Math.round(c.t0||ts),ivs=c.pausedIntervals;if(!Array.isArray(ivs)||!ivs.length)return Math.max(0,ts-t0-(c.pausedSec||0));let p=0;for(const iv of ivs){const a=Number(iv?.from),b=Number(iv?.to);if(Number.isFinite(a)&&Number.isFinite(b)&&b>a&&ts>a)p+=Math.min(ts,b)-a}return Math.max(0,ts-t0-p)}
const rawRows=(c,entries,cols)=>entries.map(([k,v])=>{const ts=Math.round(Number(k)),t0=Math.round(c.t0||ts),wd=activeSec(ts,c),endWd=c.tEnd!=null?Math.round(c.tEnd*60):wd;return row([c.id,c.batch,c.w0>0?c.w0:'',c.we>0?c.we:'',fmtTime(t0),ts,wd,...cols.map(col=>v[col]),c.st==='done'?Math.max(0,endWd-wd):''])})
const toCsv=c=>{const e=rawEntries(c.raw);if(!e.length)return[HEAD,...rowsOf(c)].join('\n');const cols=rawCols([e]);return[row(['session_id','batch','berat_awal_g','berat_akhir_g','start_time','timestamp_detik','waktu_detik',...cols,'sisa_waktu_detik']),...rawRows(c,e,cols)].join('\n')}
export const toCsvAll=ss=>{const good=ss.filter(c=>!c.disabled),pairs=good.map(c=>[c,rawEntries(c.raw)]);if(!pairs.some(([,e])=>e.length))return[HEAD,...good.flatMap(rowsOf)].join('\n');const cols=rawCols(pairs.map(([,e])=>e));return[row(['session_id','batch','berat_awal_g','berat_akhir_g','start_time','timestamp_detik','waktu_detik',...cols,'sisa_waktu_detik']),...pairs.flatMap(([c,e])=>rawRows(c,e,cols))].join('\n')}   // satu header, baris tiap sesi berurutan (kolom session_id membedakan)
function save(text,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFFsep=;\n'+text],{type:'text/csv;charset=utf-8'}))
  a.download=name;a.click();URL.revokeObjectURL(a.href)
}
export const download=c=>save(toCsv(c),c.id+'.csv')
export const downloadAll=ss=>save(toCsvAll(ss),'semua-sesi.csv')
// Log timbang semua sesi; waktu timbang dalam detik, start_time mudah dibaca.
export function downloadWeigh(ss){
  const head=row(['session_id','batch','berat_awal_g','no','start_time','stop_detik','berat_g','resume_detik','laju_g_per_jam','sisa_detik','efektif_detik','oleh'])
  const rows=ss.filter(c=>!c.disabled).flatMap(c=>calc(c).rows.map((r,i)=>row([c.id,c.batch,c.w0>0?c.w0:'',i+1,fmtTime(c.t0),Math.round(r.st),r.w??'',r.go==null?'':Math.round(r.go),f(r.laju,2),r.sisa==null?'':Math.round(r.sisa*3600),Math.round(r.eff*3600),r.by])))
  save([head,...rows].join('\n'),'log-timbang.csv')
}
export function downloadLiveRaw(raw,H=[]){
  const entries=rawEntries(raw)
  if(entries.length){
    const cols=rawCols([entries])
    const head=row(['timestamp_detik',...cols])
    const rows=entries.map(([k,v])=>row([Math.round(Number(k)),...cols.map(col=>v[col])]))
    return save([head,...rows].join('\n'),'live-raw.csv')
  }
  const head=row(['waktu_detik','suhu_1_c','suhu_2_c','suhu_3_c','rh_rata_pct','berat_g','soil_mv'])
  const rows=(H||[]).map(p=>row([Math.round(p.t*60),...p.T.map(v=>f(v,1)),f(p.h,1),f(p.w,1),f(p.soilMv,0)]))
  save([head,...rows].join('\n'),'live-raw.csv')
}
