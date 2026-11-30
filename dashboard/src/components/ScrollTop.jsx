import {useEffect,useState} from 'react'
import {AnimatePresence,motion,useReducedMotion} from 'motion/react'
import {useT} from '../lib/i18n'
// Tombol kembali ke atas: muncul di pojok kanan bawah setelah halaman digulir cukup jauh.
// Ditaruh di Root (di luar PageTransition) supaya posisi fixed-nya tidak ikut bergeser oleh animasi halaman.
export default function ScrollTop(){
  const t=useT(),reduce=useReducedMotion(),[show,setShow]=useState(false)
  useEffect(()=>{const on=()=>setShow(window.scrollY>400);on();window.addEventListener('scroll',on,{passive:true});return()=>window.removeEventListener('scroll',on)},[])
  return <AnimatePresence>{show&&<motion.button key="up" type="button" className="up" aria-label={t('up')} title={t('up')}
    initial={{opacity:0,scale:.6,y:12}} animate={{opacity:1,scale:1,y:0}} exit={{opacity:0,scale:.6,y:12}} whileHover={{y:-3}} whileTap={{scale:.92}} transition={{duration:.2}}
    onClick={()=>window.scrollTo({top:0,behavior:reduce?'auto':'smooth'})}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/></svg></motion.button>}</AnimatePresence>
}