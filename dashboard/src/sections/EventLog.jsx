import {AnimatePresence,motion} from 'motion/react'
import Card from '../components/Card'
import Icon from '../components/Icon'
import Title from '../components/Title'
import Toggle from '../components/Toggle'
import {useT} from '../lib/i18n'
// layout: saat satu baris baru masuk di atas, baris lain bergeser mulus ke bawah, tidak meloncat.
// scroll: batasi tinggi kartu dan gulir di dalamnya (dipakai di Riwayat yang memuat 30 baris).
export default function EventLog({S,act,limit=5,cls='s6',scroll=false}){
  const t=useT()
  return <Card cls={cls+(scroll?' lgc':'')} label={t('e.t')} delay={.08}><div className="sh"><Title icon="log" tone="var(--m1)">{t('e.t')}</Title>
      {act&&!S.ro&&S.log.length>0&&<Toggle className="b stop sm" title={t('clr')} aria-label={t('clr')} onClick={()=>act('clear_events')}><Icon n="trash" className="ic"/>{t('clr')}</Toggle>}</div>
    {(l=>scroll?<div className="ls">{l}</div>:l)(<AnimatePresence initial={false}>{S.log.slice(0,limit).map(l=>
      <motion.div key={l.id} layout="position" className="r" initial={{opacity:0,y:-10}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:.25}}>
        <span>{t(l.k,l.p)}</span><span className="mut">{l.t}</span></motion.div>)}</AnimatePresence>)}</Card>
}
