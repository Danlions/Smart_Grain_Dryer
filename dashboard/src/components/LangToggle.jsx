import {motion} from 'motion/react'
import {useLang} from '../lib/i18n'
import {playTap} from '../lib/sound'
// Bendera digambar sebagai SVG (emoji bendera tidak tampil di Windows, hanya huruf "ID"/"GB").
const FLAG={
  id:<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="12" fill="#e70011"/><rect y="12" width="24" height="12" fill="#fff"/></svg>,
  en:<svg viewBox="15 0 30 30" aria-hidden="true"><rect width="60" height="30" fill="#012169"/><path d="M0 0 60 30M60 0 0 30" stroke="#fff" strokeWidth="6"/><path d="M0 0 60 30M60 0 0 30" stroke="#c8102e" strokeWidth="2"/><path d="M30 0v30M0 15h60" stroke="#fff" strokeWidth="10"/><path d="M30 0v30M0 15h60" stroke="#c8102e" strokeWidth="6"/></svg>}
export default function LangToggle(){
  const {pick,setLang,t}=useLang()
  return <div className="nav" role="group" aria-label={t('lang')}>{['id','en'].map((k,i)=>
    <motion.button key={k} className="lb fl" aria-pressed={pick===k} aria-label={t('lang.'+k)} title={t('lang.'+k)} onClick={()=>{playTap();setLang(k)}} whileTap={{scale:.95}}>
      {pick===k&&<motion.span className="ul" layoutId="lang-ul" transition={{type:'spring',stiffness:380,damping:30}}/>}<motion.span style={{display:'flex'}} initial={{scale:0,rotate:-90}} animate={{scale:pick===k?1.08:1,rotate:0}} transition={{type:'spring',stiffness:300,damping:16,delay:.35+i*.1}} whileHover={{scale:1.18,rotate:8}}>{FLAG[k]}</motion.span></motion.button>)}</div>
}
