import {useEffect,useRef,useState} from 'react'
import {AnimatePresence,motion} from 'motion/react'
import {alertOf,isStale} from '../lib/sim'
import {useT} from '../lib/i18n'
import {playAlarm,unlockAudio} from '../lib/sound'

// AnimatePresence menahan elemen lama sampai animasi keluarnya selesai, jadi pergantian peringatan terlihat sebagai perubahan.
export default function AlertBar({S}){
  const t=useT(),raw=alertOf(S),[cleared,setCleared]=useState(null),[now,setNow]=useState(()=>Math.floor(Date.now()/1000)),prevK=useRef(raw.k)
  const counting=Boolean(S.live&&raw.k==='a.finWait'&&S.finishUntil!=null&&!isStale(S))
  useEffect(()=>{
    window.addEventListener('pointerdown',unlockAudio,{once:true});window.addEventListener('keydown',unlockAudio,{once:true})
    return()=>{window.removeEventListener('pointerdown',unlockAudio);window.removeEventListener('keydown',unlockAudio)}
  },[])
  useEffect(()=>{
    if(raw.k==='a.finWait'&&prevK.current!=='a.finWait')playAlarm()
    prevK.current=raw.k
  },[raw.k])
  useEffect(()=>{
    if(!counting)return
    setNow(Math.floor(Date.now()/1000))
    const id=setInterval(()=>setNow(Math.floor(Date.now()/1000)),1000)
    return()=>clearInterval(id)
  },[counting,S.finishUntil])
  const liveRaw=counting?{...raw,p:{m:Math.floor(Math.max(0,Math.round(S.finishUntil-now))/60),s:Math.max(0,Math.round(S.finishUntil-now))%60}}:raw
  const key=(S.cur?.id||'')+':'+liveRaw.k,canClear=liveRaw.k==='a.stop'||liveRaw.k==='a.done'||liveRaw.k==='a.pause'
  const a=canClear&&cleared===key?{lv:'',k:'a.none'}:liveRaw
  return <div style={{margin:'14px 0'}} role="status" aria-live="polite"><AnimatePresence mode="wait" initial={false}>
    <motion.div key={a.lv+a.k} className={'al '+a.lv} style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12}}
      initial={{opacity:0,y:-8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} transition={{duration:.2}}>
      <span>{t(a.k,a.p)}</span>
      {canClear&&cleared!==key&&<button type="button" className="b sm" onClick={()=>setCleared(key)}>{t('clr')}</button>}
    </motion.div>
  </AnimatePresence></div>
}
