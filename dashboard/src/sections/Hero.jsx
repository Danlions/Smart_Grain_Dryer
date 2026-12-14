import {useEffect,useState} from 'react'
import {motion,useReducedMotion} from 'motion/react'
import Card from '../components/Card'
import Title from '../components/Title'
import LineChart from '../components/LineChart'
import LineKey from '../components/LineKey'
import {Duration,f0,f1} from '../lib/format'
import {useT} from '../lib/i18n'
import {Me,TG,hist,isStale,kOf,progress,remOf,weight} from '../lib/sim'
import {mvOfKa} from '../lib/soilCal'
// Angka prediksi sisa waktu. Animasi "proses" (tiga titik melompat bergantian) hanya muncul saat aktuator berubah
// (heater/kipas/drum dinyalakan atau dimatikan, termasuk otomatis oleh mode atau pengaman suhu), karena saat itulah prediksi melompat.
// Perubahan angka rutin tiap tick tidak memicunya. sig = gabungan status aktuator.
function Eta({r,ok,done,active,sig}){
  const t=useT(),reduce=useReducedMotion(),[calc,setCalc]=useState(false),[ps,setPs]=useState(sig),target=!ok?null:done?0:r
  // calc dinyalakan SAAT render (bukan di effect): effect baru jalan setelah frame digambar, sehingga angka baru sempat terlihat sekilas sebelum titik muncul.
  if(ps!==sig){setPs(sig);if(!reduce)setCalc(true)}
  useEffect(()=>{
    if(!calc)return
    const id=setTimeout(()=>setCalc(false),1000)   // sig berubah lagi saat proses berjalan: timer diulang
    return()=>clearTimeout(id)
  },[calc,ps])
  return <div><Title icon="clock" tone="var(--gold)" style={{marginBottom:6}}>{t('h.rem')}</Title>
    <p className={'big eta'+(target!=null||calc?'':' inv')}>{calc
      ?<span key="c" className="dots" role="status" aria-label={t('h.calc')}><i/><i/><i/></span>
      :<span key="n" className="pop">{target!=null?<Duration m={target}/>:!ok?t('inv'):<small>{active?t('wait'):'—'}</small>}</span>}</p></div>
}
export default function Hero({S}){
  const t=useT(),ok=!isStale(S),r=remOf(S),pr=progress(S),k=kOf(S,r)
  const pj=r?Array.from({length:25},(_,i)=>{const q=S.t+r*i/24;return[q,Me+(S.M-Me)*Math.exp(-(q-S.t)*k)]}):[]
  const xm=Math.max(S.t,ok&&r?S.t+r:S.t*1.4,0)
  const soilPts=S.live?S.H.filter(p=>p.soilMv!=null):[],hasSoil=soilPts.length>0
  // Mode live menggambar mV sensor. Target 14% dan proyeksi ML (dalam %) diubah ke mV dengan kalibrasi firmware pada suhu saat ini.
  // Proyeksi digeser agar mulai tepat di mV terakhir; geseran mengecil ke nol sehingga ujungnya tetap jatuh di garis target.
  const tgMv=hasSoil?mvOfKa(TG,S.T):null,lastMv=hasSoil?soilPts[soilPts.length-1].soilMv:null
  const pjMv=hasSoil&&pj.length?(()=>{const d0=lastMv-mvOfKa(S.M,S.T);return pj.map(([q,m],i)=>[q,mvOfKa(m,S.T)+d0*(1-i/(pj.length-1))])})():[]
  const mvs=hasSoil?[...soilPts.map(p=>p.soilMv),tgMv,...pjMv.map(q=>q[1])]:[]
  const sMin=hasSoil?Math.min(...mvs):0,sMax=hasSoil?Math.max(...mvs):0
  const my0=hasSoil?Math.max(0,Math.floor(sMin/100)*100-100):10,my1=hasSoil?Math.max(my0+200,Math.ceil((sMax+20)/100)*100):Math.max(35,Math.ceil(S.m0/5)*5)
  return <Card cls="s8" label={t('h.rem')}>
    <div className="hero"><Eta r={r} ok={ok} done={S.done} active={S.active} sig={''+S.h+S.f+S.d}/>
      <div className="stats"><div><span className="mut">{t('mo')}</span><b>{S.live&&S.H.length===0&&S.lastM==null?'—':f1(S.M)+'%'}</b><span className="mut">{t('tg')}</span></div>
      {/* Berat realtime dimatikan (hardware tidak menghitung berat realtime); tampilkan berat input/awal */}
      {/* <div><span className="mut">{t('wt')}</span><b>{S.live&&S.H.length===0&&S.lastW==null?'—':f0(weight(S))+' g'}</b><span className="mut">{t('w0',{w:f0(S.w0)})}</span></div> */}
      <div><span className="mut">{t('ss.w0')}</span><b>{S.w0>0?f0(S.w0)+' g':'—'}</b><span className="mut">{S.cur?.wt>0?t('d.tw',{w:f0(S.cur.wt)}):''}</span></div></div></div>
    <div className="mut" style={{display:'flex',justifyContent:'space-between'}}><span>{t('pg')}</span><span>{Math.round(pr)}%</span></div>
    <div className="bar" role="progressbar" aria-label={t('pg')} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(pr)}>
      {/* pegas: bar bergerak mulus ke nilai baru, jadi pembaruan tiap 3 detik terbaca sebagai gerak, bukan lompatan */}
      <motion.i initial={{width:'0%'}} animate={{width:pr+'%'}} transition={{type:'spring',stiffness:80,damping:20}}/></div>
    <Title icon="drop" tone="var(--gold)">{t(hasSoil?'mc.mv':'mc')}</Title>
    <LineChart y0={my0} y1={my1} xmax={xm} label={t('mca')} hl={[{v:hasSoil?tgMv:TG,c:'var(--grn)'}]}
      series={[{d:hasSoil?pjMv:pj,c:'var(--gold)',da:'6 4',w:2,name:t('k.p'),unit:hasSoil?'mV':'%',dec:hasSoil?0:1},{d:hist(S,p=>hasSoil?p.soilMv:p.m),c:'var(--gold)',name:t('mo'),unit:hasSoil?'mV':'%',dec:hasSoil?0:1}]}/>
    <div className="lg"><LineKey c="var(--gold)">{t('k.m')}</LineKey><LineKey c="var(--gold)" da="6 4" w={2}>{t('k.p')}</LineKey><LineKey c="var(--grn)" da="5 4" w={2}>{t('k.t')}</LineKey></div>
  </Card>
}
