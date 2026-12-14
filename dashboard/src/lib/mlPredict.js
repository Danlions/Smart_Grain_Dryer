// Prediksi sisa waktu pengeringan langsung di dashboard, memakai model final dari notebook ML
// (StandardScaler + LinearRegression, bobot di mlModel.json). Fitur dihitung sama persis dengan ml/infer.py
// mode live, sehingga hasilnya sama dengan skrip Python tanpa perlu menjalankan skrip apa pun.
import M from './mlModel.json'

const fin=v=>typeof v==='number'&&Number.isFinite(v)
const mean=a=>{const v=a.filter(fin);return v.length?v.reduce((s,x)=>s+x,0)/v.length:NaN}
const JEDA_MAKS=5*60   // jeda pembacaan > 5 menit (alat terputus) hanya dihitung 15 detik, sama dengan notebook
const JEDA_GANTI=15
const N5=20            // 20 pembacaan x 15 detik = 5 menit

// raw: readings/{sesi} dari Firebase ({timestamp: pembacaan}); startTime: sessions/{sesi}/start_time (detik epoch)
export function featuresOf(raw,startTime,w0,m0){
  const rows=Object.keys(raw||{}).filter(k=>/^\d+$/.test(k)).map(Number).sort((a,b)=>a-b)
    .map(ts=>({ts,r:raw[ts]})).filter(({r})=>r&&typeof r==='object'&&'soil_mv' in r)
    .map(({ts,r})=>({ts,dt:ts-startTime,T:[r.temp_1,r.temp_2,r.temp_3],R:[r.rh_1,r.rh_2,r.rh_3],soil:fin(r.soil_mv)?r.soil_mv:NaN,rpm:fin(r.rpm)?r.rpm:NaN,h:String(r.heater_on).toLowerCase()==='true'}))
    .filter(x=>x.T.some(fin)&&x.dt>0)
  if(!rows.length)return null
  let det=0
  const suhu=[],soil=[]
  rows.forEach((x,i)=>{let j=i?x.dt-rows[i-1].dt:x.dt;if(j>JEDA_MAKS)j=JEDA_GANTI;det+=j;suhu.push(mean(x.T));soil.push(x.soil)})
  const n=rows.length,last=rows[n-1]
  const f={
    menit:det/60,
    suhu:suhu[n-1],
    rh:mean(last.R),
    suhu_5mnt:mean(suhu.slice(-N5)),
    soil_mv:soil[n-1],
    soil_naik:soil[n-1]-soil[0],
    soil_laju_5mnt:n>N5?(soil[n-1]-soil[n-1-N5])/5:0,
    rpm:last.rpm,
    heater_on:last.h?1:0,
    berat_awal_g:w0,
    kadar_air_awal_pct:m0,
  }
  return{f,ts:last.ts}
}

export function predictRemaining(f){
  let y=M.intercept
  for(let i=0;i<M.fitur.length;i++){
    const x=f[M.fitur[i]]
    if(!fin(x))return null   // fitur kosong (sensor tidak terbaca): jangan menebak
    y+=M.coef[i]*(x-M.mean[i])/M.scale[i]
  }
  return Math.max(0,y)
}

// Hasil berbentuk sama dengan predictions/{sesi}/{ts} yang ditulis ml/infer.py
export function predictSession(raw,startTime,w0,m0){
  if(!(w0>0)||!(m0>0))return null
  const x=featuresOf(raw,startTime,w0,m0)
  if(!x)return null
  const r=predictRemaining(x.f)
  if(r==null)return null
  const sisa=Math.round(r*10)/10
  return{remaining_time_min:sisa,predicted_final_weight_g:Math.round(w0*(1-M.target_susut)*10)/10,target_reached:r<=0.5,model_version:M.versi,based_on_reading_ts:x.ts}
}

export const ML_VERSION=M.versi
