import {useId,useState} from 'react'
import {motion,useReducedMotion} from 'motion/react'
import {f0,f1} from '../lib/format'
import {useT} from '../lib/i18n'
// Animasi saat grafik pertama masuk layar: sumbu memudar, garis "tergambar" dari kiri ke kanan (lewat clipPath),
// lalu titik data terbaru melenting. Hanya sekali; pembaruan data berikutnya tidak mengulang animasi.
// Hover/sentuh: garis penuntun tegak + kotak detail berisi waktu dan nilai tiap garis di titik data terdekat.
// Tiap seri boleh membawa name (nama di kotak detail), unit (satuan), dan dec (jumlah desimal, 0 atau 1).
const EASE=[.22,1,.36,1]
const near=(d,tv)=>{let b=null,bd=1e9;for(const q of d){if(q[1]==null)continue;const k=Math.abs(q[0]-tv);if(k<bd){bd=k;b=q}}return b}
export default function LineChart({series,y0,y1,xmax,label,hl=[]}){
  const t=useT(),reduce=useReducedMotion(),id='lc'+useId().replace(/[^a-z0-9]/gi,''),W=320,H=140,L=34,R=8,T=8,B=20,ys=y1-y0
  const [tv,setTv]=useState(null)   // waktu (menit) di bawah penunjuk; null = tidak sedang disorot
  const xs=xmax>0?xmax:1,X=v=>L+v/xs*(W-L-R),Y=v=>T+(1-(v-y0)/ys)*(H-T-B)
  const fade={h:{opacity:0},s:{opacity:1,transition:{duration:.45}}}
  const move=e=>{const b=e.currentTarget.getBoundingClientRect(),vx=(e.clientX-b.left)/b.width*W
    setTv(Math.max(0,Math.min(xmax,(vx-L)/(W-L-R)*xmax)))}
  // titik acuan = titik data terdekat dari penunjuk (di antara semua seri); seri lain ikut jika punya titik sedekat itu
  let hov=null
  if(tv!=null){let ref=null,rd=1e9
    series.forEach(r=>{const q=near(r.d,tv);if(q){const k=Math.abs(q[0]-tv);if(k<rd){rd=k;ref=q[0]}}})
    if(ref!=null){const rows=series.map(r=>{const q=near(r.d,ref);return q&&Math.abs(q[0]-ref)<=xmax/45?{r,q}:null}).filter(Boolean);hov={x:ref,rows}}}
  const hh=hov&&Math.floor(hov.x/60),hm=hov&&Math.round(hov.x%60)
  return <div className="lc">
    <motion.svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} initial={reduce?'s':'h'} whileInView="s" viewport={{once:true,amount:.35}}
      onPointerMove={move} onPointerDown={move} onPointerLeave={()=>setTv(null)} onPointerCancel={()=>setTv(null)} style={{cursor:'crosshair',touchAction:'pan-y'}}>
      <defs><clipPath id={id}><motion.rect x={L-3} y={0} height={H} variants={{h:{width:0},s:{width:W-L+3,transition:{duration:1.2,ease:EASE,delay:.3}}}}/></clipPath></defs>
      <motion.g variants={fade}>
        {[0,1,2].map(i=>{const v=y0+ys*i/2;return <g key={i}><line x1={L} x2={W-R} y1={Y(v)} y2={Y(v)} stroke="var(--ln)"/><text x={L-4} y={Y(v)+3} textAnchor="end">{Math.round(v)}</text></g>})}
        <text x={L} y={H-5}>0</text><text x={W-R} y={H-5} textAnchor="end">{(()=>{const m=Math.round(xmax),h=Math.floor(m/60),r=m%60;return h?(r?h+t('u.h')+' '+r+t('u.m'):h+t('u.h')):r+' '+t('u.m')})()}</text>
      </motion.g>
      <rect x={L} y={T} width={W-L-R} height={H-T-B} fill="transparent"/>
      <g clipPath={`url(#${id})`}>
        {hl.map((h,i)=><line key={i} x1={L} x2={W-R} y1={Y(h.v)} y2={Y(h.v)} stroke={h.c} strokeWidth="1.5" strokeDasharray="5 4"/>)}
        {series.map((r,i)=>{const p=r.d.filter(q=>q[1]!=null).map(q=>X(q[0]).toFixed(1)+','+Y(q[1]).toFixed(1)).join(' ')
          return p&&<polyline key={i} fill="none" stroke={r.c} strokeWidth={r.w||2.5} strokeDasharray={r.da||''} strokeLinejoin="round" points={p}/>})}
      </g>
      {series.map((r,i)=>{const v=r.d.filter(q=>q[1]!=null),e=v[v.length-1]
        return !r.da&&e&&<motion.circle key={i} cx={X(e[0])} cy={Y(e[1])} r="3.6" fill={r.c} stroke="#fff" strokeOpacity=".85" strokeWidth="1.2"
          variants={{h:{scale:0,opacity:0},s:{scale:1,opacity:1,transition:{type:'spring',stiffness:380,damping:16,delay:1.3}}}}/>})}
      {hov&&<g pointerEvents="none"><line x1={X(hov.x)} x2={X(hov.x)} y1={T} y2={H-B} stroke="#fff" strokeOpacity=".55" strokeWidth="1"/>
        {hov.rows.map(({r,q},i)=><circle key={i} cx={X(q[0])} cy={Y(q[1])} r="4" fill={r.c} stroke="#fff" strokeWidth="1.5"/>)}</g>}
    </motion.svg>
    {hov&&<div className="tip" aria-hidden="true" style={{left:X(hov.x)/W*100+'%',transform:X(hov.x)>W*.6?'translateX(calc(-100% - 12px))':'translateX(12px)'}}>
      <b>{hh?hh+t('u.h')+' ':''}{hm}{t('u.m')}</b>
      {hov.rows.map(({r,q},i)=><div key={i}><span className="tl"><i className="td" style={{background:r.c}}/>{r.name}</span><span className="tv">{(r.dec===0?f0:f1)(q[1])}{r.unit?' '+r.unit:''}</span></div>)}</div>}
  </div>
}
