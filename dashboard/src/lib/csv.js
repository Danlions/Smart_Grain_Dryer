// CSV per sesi dan CSV gabungan semua sesi. Data mentah sesi tidak diubah; label sisa_waktu dihitung saat ekspor, hanya untuk sesi selesai.
const f=(v,d)=>v==null?'':v.toFixed(d)   // sensor tidak valid = sel kosong
const HEAD='session_id,batch,waktu_menit,suhu_1_c,suhu_2_c,suhu_3_c,rh_rata_pct,berat_g,kadar_air_pct,sisa_waktu_menit,dipakai_training'
const rowsOf=c=>c.H.map(p=>[c.id,c.batch,p.t,...p.T.map(v=>f(v,1)),f(p.h,1),f(p.w,1),f(p.m,2),c.st==='done'?c.tEnd-p.t:'',c.trainable===null?'':c.trainable?'ya':'tidak'].join(','))
const toCsv=c=>[HEAD,...rowsOf(c)].join('\n')
export const toCsvAll=ss=>[HEAD,...ss.flatMap(rowsOf)].join('\n')   // satu header, baris tiap sesi berurutan (kolom session_id membedakan)
function save(text,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/csv'}))
  a.download=name;a.click();URL.revokeObjectURL(a.href)
}
export const download=c=>save(toCsv(c),c.id+'.csv')
export const downloadAll=ss=>save(toCsvAll(ss),'semua-sesi.csv')
