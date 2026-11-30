import {AnimatePresence,motion} from 'motion/react'
import Card from '../components/Card'
import Title from '../components/Title'
import {useT} from '../lib/i18n'
// layout: saat satu baris baru masuk di atas, baris lain bergeser mulus ke bawah, tidak meloncat.
// scroll: batasi tinggi kartu dan gulir di dalamnya (dipakai di Riwayat yang memuat 30 baris).
export default function EventLog({S,limit=5,cls='s6',scroll=false}){
  const t=useT()
  return <Card cls={cls+(scroll?' lgc':'')} label={t('e.t')} delay={.08}><Title icon="log" tone="var(--m1)">{t('e.t')}</Title>
    <motion.div layoutRoot style={scroll?undefined:{overflow:'hidden'}}>
    {(l=>scroll?<div className="ls">{l}</div>:l)(<AnimatePresence initial={false}>{S.log.slice(0,limit).map(l=>
      <motion.div key={l.id} layout="position" className="r" initial={{opacity:0,y:-10}} animate={{opacity:1,y:0}} exit={{opacity:0,height:0,marginBottom:0,paddingBottom:0}} transition={{duration:.25}}>
        <span>{t(l.k,l.p)}</span><span className="mut">{l.t}</span></motion.div>)}</AnimatePresence>)}
    </motion.div></Card>
}
