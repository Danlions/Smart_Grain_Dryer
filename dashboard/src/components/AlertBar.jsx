import {AnimatePresence,motion} from 'motion/react'
import {alertOf} from '../lib/sim'
import {useT} from '../lib/i18n'
// AnimatePresence menahan elemen lama sampai animasi keluarnya selesai, jadi pergantian peringatan terlihat sebagai perubahan.
export default function AlertBar({S}){
  const t=useT(),a=alertOf(S)
  return <div style={{margin:'14px 0'}} role="status" aria-live="polite"><AnimatePresence mode="wait" initial={false}>
    <motion.div key={a.lv+a.k} className={'al '+a.lv} initial={{opacity:0,y:-8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} transition={{duration:.2}}>{t(a.k,a.p)}</motion.div>
  </AnimatePresence></div>
}
