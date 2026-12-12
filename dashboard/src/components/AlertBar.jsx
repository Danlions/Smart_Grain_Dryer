import {useEffect,useRef,useState} from 'react'
import {AnimatePresence,motion} from 'motion/react'
import {alertOf,isStale} from '../lib/sim'
import {useT} from '../lib/i18n'

let audioCtx=null
function playChime(){
  try{
    const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return
    if(!audioCtx)audioCtx=new Ctx()
    if(audioCtx.state==='suspended')audioCtx.resume()
    const t0=audioCtx.currentTime
    // 6 siklus alarm dua nada (~4 detik total) saat masuk status pemerataan 14%
    for(let k=0;k<6;k++){
      const base=t0+k*0.68
      ;[880,1174.66].forEach((freq,i)=>{
        const osc=audioCtx.createOscillator(),gain=audioCtx.createGain()
        const st=base+i*0.24
        osc.type='triangle';osc.frequency.setValueAtTime(freq,st)
        gain.gain.setValueAtTime(0.0001,st)
        gain.gain.exponentialRampToValueAtTime(0.24,st+0.02)
        gain.gain.exponentialRampToValueAtTime(0.0001,st+0.22)
        osc.connect(gain);gain.connect(audioCtx.destination)
        osc.start(st);osc.stop(st+0.24)
      })
    }
  }catch{}
}

// AnimatePresence menahan elemen lama sampai animasi keluarnya selesai, jadi pergantian peringatan terlihat sebagai perubahan.
export default function AlertBar({S}){
  const t=useT(),raw=alertOf(S),[cleared,setCleared]=useState(null),[now,setNow]=useState(()=>Math.floor(Date.now()/1000)),prevK=useRef(raw.k)
  const counting=Boolean(S.live&&raw.k==='a.finWait'&&S.finishUntil!=null&&!isStale(S))
  useEffect(()=>{
    const unlock=()=>{try{const Ctx=window.AudioContext||window.webkitAudioContext;if(Ctx&&!audioCtx)audioCtx=new Ctx();if(audioCtx?.state==='suspended')audioCtx.resume()}catch{}}
    window.addEventListener('pointerdown',unlock,{once:true});window.addEventListener('keydown',unlock,{once:true})
    return()=>{window.removeEventListener('pointerdown',unlock);window.removeEventListener('keydown',unlock)}
  },[])
  useEffect(()=>{
    if(raw.k==='a.finWait'&&prevK.current!=='a.finWait')playChime()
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
