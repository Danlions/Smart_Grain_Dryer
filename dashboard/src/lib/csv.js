// CSV per sesi dan CSV gabungan semua sesi. Data mentah sesi tidak diubah; label sisa_waktu dihitung saat ekspor, hanya untuk sesi selesai.
import {calc} from './weigh'
const f=(v,d)=>v==null?'':v.toFixed(d)   // sensor tidak valid = sel kosong
const HEAD='session_id,batch,waktu_menit,suhu_1_c,suhu_2_c,suhu_3_c,rh_rata_pct,berat_g,kadar_air_pct,sisa_waktu_menit,dipakai_training'
const rowsOf=c=>c.H.map(p=>[c.id,c.batch,p.t,...p.T.map(v=>f(v,1)),f(p.h,1),f(p.w,1),f(p.m,2),c.st==='done'?c.tEnd-p.t:'',c.trainable===null?'':c.trainable?'ya':'tidak'].join(','))
const rawEntries=raw=>Object.entries(raw||{}).filter(([k,v])=>Number.isFinite(Number(k))&&v&&typeof v==='object').sort((a,b)=>Number(a[0])-Number(b[0]))
const rawCols=list=>{const cols=[];list.forEach(entries=>entries.forEach(([,v])=>Object.keys(v).forEach(k=>{if(!cols.includes(k))cols.push(k)})));return cols}
const rawRows=(c,entries,cols)=>entries.map(([k,v])=>{const ts=Number(k),wm=Math.max(0,(ts-c.t0)/60);return[c.id,c.batch,k,new Date(ts*1000).toISOString(),wm.toFixed(2),...cols.map(col=>v[col]==null?'':String(v[col])),c.st==='done'?Math.max(0,(c.tEnd??wm)-wm).toFixed(2):'',c.trainable===null?'':c.trainable?'ya':'tidak'].join(',')})
const toCsv=c=>{const e=rawEntries(c.raw);if(!e.length)return[HEAD,...rowsOf(c)].join('\n');const cols=rawCols([e]);return[['session_id','batch','timestamp','waktu_utc','waktu_menit',...cols,'sisa_waktu_menit','dipakai_training'].join(','),...rawRows(c,e,cols)].join('\n')}
export const toCsvAll=ss=>{const pairs=ss.map(c=>[c,rawEntries(c.raw)]);if(!pairs.some(([,e])=>e.length))return[HEAD,...ss.flatMap(rowsOf)].join('\n');const cols=rawCols(pairs.map(([,e])=>e));return[['session_id','batch','timestamp','waktu_utc','waktu_menit',...cols,'sisa_waktu_menit','dipakai_training'].join(','),...pairs.flatMap(([c,e])=>rawRows(c,e,cols))].join('\n')}   // satu header, baris tiap sesi berurutan (kolom session_id membedakan)
function save(text,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/csv'}))
  a.download=name;a.click();URL.revokeObjectURL(a.href)
}
export const download=c=>save(toCsv(c),c.id+'.csv')
export const downloadAll=ss=>save(toCsvAll(ss),'semua-sesi.csv')
// Log timbang semua sesi; waktu epoch detik supaya bisa digabung dengan readings/<session_id>.
export function downloadWeigh(ss){
  const head='session_id,batch,no,stop_epoch_s,stop_utc,berat_g,resume_epoch_s,kadar_air_pct,laju_g_per_jam,sisa_menit,jam_efektif,oleh'
  const iso=s=>s==null?'':new Date(s*1000).toISOString()
  const rows=ss.flatMap(c=>calc(c).rows.map((r,i)=>[c.id,c.batch,i+1,r.st,iso(r.st),r.w??'',r.go??'',f(r.m,2),f(r.laju,2),r.sisa==null?'':Math.round(r.sisa*60),r.eff.toFixed(3),'"'+String(r.by).replace(/"/g,'""')+'"'].join(',')))
  save([head,...rows].join('\n'),'log-timbang.csv')
}
export function downloadLiveRaw(raw,H=[]){
  const entries=Object.entries(raw||{}).filter(([k,v])=>Number.isFinite(Number(k))&&v&&typeof v==='object').sort((a,b)=>Number(a[0])-Number(b[0]))
  if(entries.length){
    const cols=[];entries.forEach(([,v])=>Object.keys(v).forEach(k=>{if(!cols.includes(k))cols.push(k)}))
    const head=['timestamp','waktu_utc',...cols].join(',')
    const rows=entries.map(([k,v])=>[k,new Date(Number(k)*1000).toISOString(),...cols.map(c=>v[c]==null?'':String(v[c]))].join(','))
    return save([head,...rows].join('\n'),'live-raw.csv')
  }
  const head='waktu_menit,suhu_1_c,suhu_2_c,suhu_3_c,rh_rata_pct,berat_g,kadar_air_pct,soil_mv'
  const rows=(H||[]).map(p=>[p.t,...p.T.map(v=>f(v,1)),f(p.h,1),f(p.w,1),f(p.m,2),f(p.soilMv,0)].join(','))
  save([head,...rows].join('\n'),'live-raw.csv')
}
