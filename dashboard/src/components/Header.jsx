import {motion} from 'motion/react'
import LangToggle from './LangToggle'
import {useT} from '../lib/i18n'
// Bilah atas melayang (sticky): satu pil kaca berisi logo + judul dan tab halaman; tombol bahasa pil terpisah di kanan.
// hidden: tersembunyi selama pemuat pertama, lalu memudar masuk (hanya opacity agar animasi garis bawah navigasi tidak terganggu).
export default function Header({route,hidden}){
  const t=useT()
  const links=[['dasbor','#/','nav.d'],['riwayat','#/riwayat','nav.h']]
  return <motion.header className="hd" initial={{opacity:0}} animate={{opacity:hidden?0:1}} transition={{duration:.5,ease:'easeOut'}} style={{pointerEvents:hidden?'none':'auto'}}>
    <div className="fp"><h1 className="bn"><img src="/favicon.svg" alt="" width="30" height="30"/><span className="bt">Smart Grain Dryer</span></h1>
      <nav className="nav tabs" aria-label={t('nav.l')}>{links.map(([k,h,l])=><motion.a key={k} href={h} className={route===k?'on':''} aria-current={route===k?'page':undefined} whileTap={{scale:.95}}>
        {/* layoutId: Motion memindahkan kaca sorotan yang sama dari tautan lama ke tautan baru; pegas agak longgar agar terasa seperti cairan */}
        {route===k&&<motion.span className="ul" layoutId="nav-ul" transition={{type:'spring',stiffness:380,damping:30}}/>}<span>{t(l)}</span></motion.a>)}</nav></div>
    <LangToggle/>
  </motion.header>
}
