import {useState} from 'react'
import {AnimatePresence,motion} from 'motion/react'
import {alertOf} from '../lib/sim'
import {useT} from '../lib/i18n'
// AnimatePresence menahan elemen lama sampai animasi keluarnya selesai, jadi pergantian peringatan terlihat sebagai perubahan.
export default function AlertBar({S}){
  const t=useT(),raw=alertOf(S),[cleared,setCleared]=useState(null)
  const key=(S.cur?.id||'')+':'+raw.k,canClear=raw.k==='a.stop'||raw.k==='a.done'
  const a=canClear&&cleared===key?{lv:'',k:'a.none'}:raw
  return <div style={{margin:'14px 0'}} role="status" aria-live="polite"><AnimatePresence mode="wait" initial={false}>
    <motion.div key={a.lv+a.k} className={'al '+a.lv} style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12}}
      initial={{opacity:0,y:-8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} transition={{duration:.2}}>
      <span>{t(a.k,a.p)}</span>
      {canClear&&cleared!==key&&<button type="button" className="b sm" onClick={()=>setCleared(key)}>{t('clr')}</button>}
    </motion.div>
  </AnimatePresence></div>
}
