import {motion,useReducedMotion} from 'motion/react'
import Card from '../components/Card'
import useSpin from '../hooks/useSpin'
import {useT} from '../lib/i18n'
import {isStale,sensors,weight} from '../lib/sim'
import {f1} from '../lib/format'
const CX=380,CY=122,R=82
// Butir gabah: posisi acak tetap (deterministik) agar tidak berubah tiap render.
let sd=7;const rnd=()=>(sd=(sd*9301+49297)%233280)/233280
const DOTS=Array.from({length:120},(_,i)=>({x:CX-78+rnd()*156,y:CY-24+rnd()*110,r:2.6+rnd()*1.5,c:i%3?'var(--gold)':'var(--gold2)'}))
const rot={transformBox:'fill-box',originX:.5,originY:.5}
const pipe={fill:'url(#mt)',stroke:'var(--m2)',strokeWidth:2}
export default function Machine({S}){
  const t=useT(),reduce=useReducedMotion(),stale=isStale(S),run=!stale&&!S.done
  const drum=useSpin(S.d&&run,45),fan=useSpin(S.f&&run,540)
  const heat=S.h&&run,vent=heat&&S.f,s=sensors(S),gh=2*R*(.2+.22*weight(S)/S.w0)
  const T=i=>i===2&&S.bad?'—':f1(s.T[i])+' °C',pc=['var(--s1)','var(--s2)','var(--s3)']
  return <Card cls="s12" label={t('m.title')} delay={.05}>
    <h2>{t('m.title')}</h2>
    <svg viewBox="0 0 720 252" role="img" aria-label={t('m.aria',{h:t(S.h?'on1':'off1'),f:t(S.f?'on1':'off1'),d:t(S.d?'m.spin':'m.still')})}>
      <defs>
        <linearGradient id="mt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{stopColor:'var(--m1)'}}/><stop offset="1" style={{stopColor:'var(--m2)'}}/></linearGradient>
        <radialGradient id="gl"><stop offset="0" style={{stopColor:'var(--heat)',stopOpacity:.7}}/><stop offset="1" style={{stopColor:'var(--heat)',stopOpacity:0}}/></radialGradient>
        <clipPath id="dr"><circle cx={CX} cy={CY} r={R}/></clipPath>
        <clipPath id="lv"><rect x={CX-R} y={CY+R-gh} width={2*R} height={gh}/></clipPath>
      </defs>
      <line x1="20" x2="700" y1="230" y2="230" stroke="var(--ln)" strokeWidth="2"/>
      {/* penyangga */}
      {[[62,160,16],[190,152,10],[250,152,10],[292,216,28],[440,216,28]].map(([x,y,w],i)=><rect key={i} x={x} y={y} width={w} height={230-y} fill="var(--m2)"/>)}
      {/* kipas */}
      <circle cx="70" cy="122" r="42" fill="var(--dr)" stroke="var(--m2)" strokeWidth="5"/>
      <g transform="translate(70 122)"><motion.g style={{...rot,rotate:fan}} opacity={S.f?1:.45}>
        <circle r="30" fill="transparent"/>
        {[0,1,2,3,4,5].map(i=><path key={i} transform={`rotate(${i*60})`} d="M0 0C7-8 12-20 3-31C-6-22-6-9 0 0Z" fill="var(--hum)"/>)}</motion.g><circle r="6" fill="var(--ink)"/></g>
      {/* saluran dan pemanas */}
      <rect x="112" y="106" width="66" height="32" {...pipe}/><rect x="266" y="108" width="12" height="28" {...pipe}/>
      <rect x="176" y="92" width="92" height="60" rx="10" {...pipe}/><rect x="184" y="100" width="76" height="44" rx="6" fill="var(--dr)"/>
      <motion.ellipse cx="222" cy="122" rx="44" ry="26" fill="url(#gl)" initial={false} animate={{opacity:heat?(reduce?.8:[.4,1,.4]):0}} transition={heat&&!reduce?{duration:1.8,repeat:Infinity}:{duration:.3}}/>
      <polyline fill="none" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" stroke={heat?'var(--heat)':'var(--mut)'} opacity={heat?1:.55} points="192,112 202,132 212,112 222,132 232,112 242,132 252,112"/>
      {/* badan mesin dan drum */}
      <rect x="276" y="26" width="208" height="190" rx="20" {...pipe}/>
      <circle cx={CX} cy={CY} r={R+7} fill="var(--m2)"/><circle cx={CX} cy={CY} r={R} fill="var(--dr)"/>
      <g clipPath="url(#dr)"><g clipPath="url(#lv)"><rect x={CX-R} y={CY-R} width={2*R} height={2*R} fill="var(--gold)" opacity=".35"/>{DOTS.map((d,i)=><circle key={i} cx={d.x} cy={d.y} r={d.r} fill={d.c}/>)}</g></g>
      <motion.g style={{...rot,rotate:drum}} stroke="var(--s1)" strokeWidth="7" strokeLinecap="round" opacity=".9">
        <circle cx={CX} cy={CY} r="70" fill="transparent" stroke="none"/>
        {[0,90,180,270].map(a=><line key={a} x1={CX+26*Math.sin(a*Math.PI/180)} y1={CY-26*Math.cos(a*Math.PI/180)} x2={CX+68*Math.sin(a*Math.PI/180)} y2={CY-68*Math.cos(a*Math.PI/180)}/>)}</motion.g>
      <circle cx={CX} cy={CY} r="11" fill="var(--s1)"/><circle cx={CX} cy={CY} r="4" fill="var(--dr)"/>
      {[[336,84],[380,62],[424,84]].map(([x,y],i)=><motion.g key={i} initial={{opacity:0,scale:0}} whileInView={{opacity:1,scale:1}} viewport={{once:true}} transition={{type:'spring',delay:.4+i*.12}} style={rot}>
        <circle cx={x} cy={y} r="10" fill={i===2&&S.bad?'var(--heat)':pc[i]}/><text x={x} y={y+4} textAnchor="middle" fontSize="12" style={{fill:'#0b1d24',fontWeight:700}}>{i+1}</text></motion.g>)}
      {/* saluran keluar dan uap */}
      <rect x="484" y="106" width="84" height="32" {...pipe}/><rect x="550" y="64" width="26" height="74" rx="4" {...pipe}/>
      {[0,1,2].map(i=><motion.circle key={i} cx={556+i*8} cy="56" r={6-i} fill="var(--hum)" initial={false}
        animate={vent&&!reduce?{y:[0,-34],opacity:[0,.6,0]}:{opacity:vent?.4:0}} transition={vent&&!reduce?{duration:2.2,repeat:Infinity,delay:i*.6}:{duration:.3}}/>)}
      {/* ESP32 */}
      <path d="M596 182H484" stroke="var(--hum)" strokeWidth="2" strokeDasharray="5 4" fill="none"/>
      <rect x="596" y="156" width="108" height="56" rx="6" fill="var(--bd)"/>
      {[0,1,2,3,4,5,6,7].map(i=><rect key={i} x={604+i*12} y="150" width="6" height="8" fill="var(--gold2)"/>)}
      <text x="610" y="190" fontSize="15" style={{fill:'#fff',fontWeight:700}}>ESP32</text>
      <motion.circle cx="688" cy="172" r="5" fill={stale?'var(--heat)':'var(--grn)'} initial={false} animate={{opacity:stale||reduce?1:[1,.25,1]}} transition={{duration:3,repeat:Infinity}}/>
      <g fontSize="12"><text x="70" y="70" textAnchor="middle">{t('m.fan')}</text><text x="222" y="82" textAnchor="middle">{t('m.heat')}</text><text x={CX} y="18" textAnchor="middle">{t('m.drum')}</text>
        <text x="590" y="96">{t('m.out')}</text>
        <text x={CX} y="248" textAnchor="middle">{t('m.sens')}: #1 {T(0)}   #2 {T(1)}   #3 {T(2)}</text></g>
    </svg>
    <div className="lg">{['m.l1','m.l2','m.l3','m.l4'].map(k=><span key={k}>{t(k)}</span>)}</div>
  </Card>
}
