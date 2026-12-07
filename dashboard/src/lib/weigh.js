// Log timbang manual: kadar air, laju, sisa waktu, dan jadwal timbang berikutnya dari berat gabah.
// Waktu dalam detik epoch, sama dengan kunci readings. Jeda (gabah di timbangan) tidak dihitung sebagai waktu pengeringan.
export const M0=12,MARGIN=3,MAXGAP=120,MINGAP=15
// M0 = 12%: EMC gabah kering di ruangan (Sadaka 2022, dari suhu dan RH ruangan terukur SHT31).
export const m0FromDry=(wk,w0)=>(1-wk*(1-M0/100)/w0)*100
export const bagOf=(w,m)=>{const k=w*(1-m/100)/(1-M0/100);return{dry:k,water:w-k}}
const num=v=>typeof v==='number'&&Number.isFinite(v)?v:null

export const listOf=c=>Object.entries(c?.weighings||{}).filter(([,r])=>r&&num(r.stop_time)!=null)
  .map(([k,r])=>({k,st:r.stop_time,w:num(r.weight_g),go:num(r.resume_time),by:r.by||''})).sort((a,b)=>a.st-b.st)
export const notesOf=c=>Object.entries(c?.notes||{}).filter(([,n])=>n&&n.text).map(([k,n])=>({k,ts:num(n.ts)||0,text:String(n.text),by:n.by||''})).sort((a,b)=>a.ts-b.ts)

export function calc(c){
  const wd=c.wd,w0=c.w0,ws=c.wt-MARGIN,t0=c.t0
  let go=t0,prev=w0,eff=0
  const rows=listOf(c).map(r=>{
    const dh=(r.st-go)/3600,laju=r.w!=null&&dh>=1/12?(prev-r.w)/dh:null   // < 5 menit: selisih berat masih di bawah derau timbangan
    if(dh>0)eff+=dh
    const m=r.w!=null&&wd?(1-wd/r.w)*100:null
    const sisa=r.w==null?null:r.w<=ws?0:laju>0?(r.w-ws)/laju:null
    if(r.w!=null)prev=r.w
    go=r.go??r.st
    return{...r,laju,m,sisa,eff}})
  return{rows,ws,ok:wd>0&&w0>0&&c.wt>0&&Number.isFinite(t0)}
}

// Timbang pertama 2 jam setelah mulai. Berikutnya dari laju terakhir: sisa > 2 jam ditimbang tiap 2 jam,
// sisa 1-2 jam di jam perkiraan, sisa <= 1 jam tiap <= 30 menit. Minimal 15 menit antar timbang.
export function nextOf(c){
  const {rows,ws,ok}=calc(c),last=rows[rows.length-1]
  if(!ok)return{k:'bad'}
  if(c.w0<=ws)return{k:'low',ws}
  if(!last)return{k:'first',at:c.t0+MAXGAP*60}
  if(last.w==null)return{k:'w'}
  if(last.go==null)return{k:'go'}
  if(last.w<=ws)return{k:'done',w:last.w,m:last.m,ws}
  if(!(last.sisa>0))return{k:'flat',at:last.go+3600}
  const s=last.sisa*60,gap=Math.max(MINGAP,s>MAXGAP?MAXGAP:s>60?s:Math.min(s,30))
  return{k:s>MAXGAP?'far':s>60?'eta':'near',at:last.go+gap*60,end:last.go+s*60,ws}
}

// Terapkan satu aksi ke sesi di memori dan kembalikan tulisan Firebase-nya (path relatif terhadap sessions/<id>).
export function weighOn(c,a){
  const W=c.weighings||(c.weighings={}),N=c.notes||(c.notes={})
  if(a.op==='add'){W[a.k]={stop_time:a.ts,by:a.by};return{m:'put',p:'weighings/'+a.k,v:W[a.k]}}
  if(a.op==='set'&&W[a.k]){for(const[f,v]of Object.entries(a.v))v==null?delete W[a.k][f]:W[a.k][f]=v;return{m:'patch',p:'weighings/'+a.k,v:a.v}}
  if(a.op==='del'){delete W[a.k];return{m:'del',p:'weighings/'+a.k}}
  if(a.op==='note'){N[a.k]={ts:a.ts,text:a.text,by:a.by};return{m:'put',p:'notes/'+a.k,v:N[a.k]}}
  return null
}

export function calUrl({title,at,details}){
  const z=s=>new Date(s*1000).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')
  return'https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:title,dates:z(at)+'/'+z(at+900),details}).toString()
}
