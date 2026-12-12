import {motion} from 'motion/react'
import LangToggle from './LangToggle'
import ThemeToggle from './ThemeToggle'
import {useT} from '../lib/i18n'
import {playTap} from '../lib/sound'
// Bilah atas melayang (sticky): satu pil kaca berisi logo + judul dan tab halaman; tombol bahasa pil terpisah di kanan.
// hidden: tersembunyi selama pemuat pertama, lalu memudar masuk (hanya opacity agar animasi garis bawah navigasi tidak terganggu).
export default function Header({route,hidden}){
  const t=useT()
  const links=[['dasbor','#/','nav.d'],['mesin','#/prototype','nav.m'],['training','#/training','nav.w'],['riwayat','#/riwayat','nav.h']]
  return <motion.header className="hd" initial={{opacity:0}} animate={{opacity:hidden?0:1}} transition={{duration:.5,ease:'easeOut'}} style={{pointerEvents:hidden?'none':'auto'}}>
    <div className="fp"><h1 className="bn"><motion.img src="/favicon.svg" alt="" width="30" height="30" initial={{scale:.4,rotate:-14,opacity:0}} animate={{scale:1,rotate:0,opacity:1}} transition={{type:'spring',stiffness:260,damping:13,delay:.15}} whileHover={{rotate:-8,scale:1.1}}/><motion.span className="bt" initial={{opacity:0,x:-10}} animate={{opacity:1,x:0}} transition={{delay:.3,duration:.4,ease:'easeOut'}}>Smart Grain Dryer</motion.span></h1>
      <nav className="nav tabs" aria-label={t('nav.l')}>{links.map(([k,h,l])=><motion.a key={k} href={h} onClick={playTap} className={route===k?'on':''} aria-current={route===k?'page':undefined} whileTap={{scale:.95}}>
        {/* layoutId: Motion memindahkan kaca sorotan yang sama dari tautan lama ke tautan baru; pegas agak longgar agar terasa seperti cairan */}
        {route===k&&<motion.span className="ul" layoutId="nav-ul" transition={{type:'spring',stiffness:380,damping:30}}/>}<span>{t(l)}</span></motion.a>)}</nav></div>
    <div className="hd-r"><LangToggle/><ThemeToggle/></div>
  </motion.header>
}
