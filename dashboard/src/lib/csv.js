// CSV per sesi dan CSV gabungan semua sesi. Data mentah sesi tidak diubah; label sisa_waktu dihitung saat ekspor, hanya untuk sesi selesai.
import {calc} from './weigh'
const f=(v,d)=>v==null?'':v.toFixed(d)   // sensor tidak valid = sel kosong
const pad=n=>String(n).padStart(2,'0')
const fmtTime=s=>{if(s==null||!Number.isFinite(Number(s)))return'';const d=new Date(Number(s)*1000);return`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`}
const DEC_COL=/^(temp_|rh_|rpm$|weight_g$|soil_pct$|moisture_pct$|est_moisture_pct$)/
const fmtVal=(col,v)=>v==null?'':typeof v==='number'&&DEC_COL.test(col)?(Number.isInteger(v)?v.toFixed(1):String(v)):String(v)
const HEAD='session_id,batch,start_time,waktu_detik,suhu_1_c,suhu_2_c,suhu_3_c,rh_rata_pct,berat_g,kadar_air_pct,sisa_waktu_detik,dipakai_training'
const rowsOf=c=>c.H.map(p=>[c.id,c.batch,fmtTime(c.t0),Math.round(p.t*60),...p.T.map(v=>f(v,1)),f(p.h,1),f(p.w,1),f(p.m,2),c.st==='done'?Math.max(0,Math.round((c.tEnd-p.t)*60)):'',c.trainable===null?'':c.trainable?'ya':'tidak'].join(','))
const rawEntries=raw=>Object.entries(raw||{}).filter(([k,v])=>Number.isFinite(Number(k))&&v&&typeof v==='object').sort((a,b)=>Number(a[0])-Number(b[0]))
const rawCols=list=>{const cols=[];list.forEach(entries=>entries.forEach(([,v])=>Object.keys(v).forEach(k=>{if(!cols.includes(k))cols.push(k)})));return cols}
const rawRows=(c,entries,cols)=>entries.map(([k,v])=>{const ts=Math.round(Number(k)),t0=Math.round(c.t0||ts),wd=Math.max(0,ts-t0),endS=c.end?Math.round(c.end.getTime()/1000):Math.round(t0+(c.tEnd??0)*60);return[c.id,c.batch,fmtTime(t0),ts,wd,...cols.map(col=>fmtVal(col,v[col])),c.st==='done'?Math.max(0,endS-ts):'',c.trainable===null?'':c.trainable?'ya':'tidak'].join(',')})
const toCsv=c=>{const e=rawEntries(c.raw);if(!e.length)return[HEAD,...rowsOf(c)].join('\n');const cols=rawCols([e]);return[['session_id','batch','start_time','timestamp_detik','waktu_detik',...cols,'sisa_waktu_detik','dipakai_training'].join(','),...rawRows(c,e,cols)].join('\n')}
export const toCsvAll=ss=>{const pairs=ss.map(c=>[c,rawEntries(c.raw)]);if(!pairs.some(([,e])=>e.length))return[HEAD,...ss.flatMap(rowsOf)].join('\n');const cols=rawCols(pairs.map(([,e])=>e));return[['session_id','batch','start_time','timestamp_detik','waktu_detik',...cols,'sisa_waktu_detik','dipakai_training'].join(','),...pairs.flatMap(([c,e])=>rawRows(c,e,cols))].join('\n')}   // satu header, baris tiap sesi berurutan (kolom session_id membedakan)
function save(text,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/csv'}))
  a.download=name;a.click();URL.revokeObjectURL(a.href)
}
export const download=c=>save(toCsv(c),c.id+'.csv')
export const downloadAll=ss=>save(toCsvAll(ss),'semua-sesi.csv')
// Log timbang semua sesi; waktu timbang dalam detik, start_time mudah dibaca.
export function downloadWeigh(ss){
  const head='session_id,batch,no,start_time,stop_detik,berat_g,resume_detik,kadar_air_pct,laju_g_per_jam,sisa_detik,efektif_detik,oleh'
  const rows=ss.flatMap(c=>calc(c).rows.map((r,i)=>[c.id,c.batch,i+1,fmtTime(c.t0),Math.round(r.st),r.w??'',r.go==null?'':Math.round(r.go),f(r.m,2),f(r.laju,2),r.sisa==null?'':Math.round(r.sisa*3600),Math.round(r.eff*3600),'"'+String(r.by).replace(/"/g,'""')+'"'].join(',')))
  save([head,...rows].join('\n'),'log-timbang.csv')
}
export function downloadLiveRaw(raw,H=[]){
  const entries=rawEntries(raw)
  if(entries.length){
    const cols=rawCols([entries])
    const head=['timestamp_detik',...cols].join(',')
    const rows=entries.map(([k,v])=>[Math.round(Number(k)),...cols.map(col=>fmtVal(col,v[col]))].join(','))
    return save([head,...rows].join('\n'),'live-raw.csv')
  }
  const head='waktu_detik,suhu_1_c,suhu_2_c,suhu_3_c,rh_rata_pct,berat_g,kadar_air_pct,soil_mv'
  const rows=(H||[]).map(p=>[Math.round(p.t*60),...p.T.map(v=>f(v,1)),f(p.h,1),f(p.w,1),f(p.m,2),f(p.soilMv,0)].join(','))
  save([head,...rows].join('\n'),'live-raw.csv')
}
