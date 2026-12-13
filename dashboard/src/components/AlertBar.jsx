import {useEffect,useRef,useState} from 'react'
import {AnimatePresence,motion} from 'motion/react'
import {alertOf,isStale} from '../lib/sim'
import {useT} from '../lib/i18n'
import Icon from './Icon'
import {isSoundMuted,playAlarm,setSoundMuted,startAlarm,stopAlarm,unlockAudio} from '../lib/sound'

// AnimatePresence menahan elemen lama sampai animasi keluarnya selesai, jadi pergantian peringatan terlihat sebagai perubahan.
export default function AlertBar({S}){
  const t=useT(),raw=alertOf(S),[cleared,setCleared]=useState(null),[now,setNow]=useState(()=>Math.floor(Date.now()/1000)),prevAlarm=useRef(false)
  const [muted,setMuted]=useState(()=>isSoundMuted()),[silencedKey,setSilencedKey]=useState(null)
  const counting=Boolean(S.live&&raw.k==='a.finWait'&&S.finishUntil!=null&&!isStale(S))
  const countdownDone=counting&&now>=S.finishUntil
  const alarmState=raw.k==='a.done'||countdownDone
  const key=(S.doneId||S.cur?.id||'')+':'+raw.k
  const alarmKey=(S.doneId||S.cur?.id||'')+':done'
  const ringing=alarmState&&!muted&&silencedKey!==alarmKey
  useEffect(()=>{
    window.addEventListener('pointerdown',unlockAudio);window.addEventListener('keydown',unlockAudio)
    return()=>{window.removeEventListener('pointerdown',unlockAudio);window.removeEventListener('keydown',unlockAudio);stopAlarm()}
  },[])
  useEffect(()=>{
    if(ringing){
      if(!prevAlarm.current)startAlarm()
    }else{
      stopAlarm()
    }
    prevAlarm.current=ringing
  },[ringing])
  useEffect(()=>{
    if(!counting)return
    setNow(Math.floor(Date.now()/1000))
    const id=setInterval(()=>setNow(Math.floor(Date.now()/1000)),1000)
    return()=>clearInterval(id)
  },[counting,S.finishUntil])
  const liveRaw=counting?{...raw,p:{m:Math.floor(Math.max(0,Math.round(S.finishUntil-now))/60),s:Math.max(0,Math.round(S.finishUntil-now))%60}}:raw
  const canClear=liveRaw.k==='a.stop'||liveRaw.k==='a.done'||liveRaw.k==='a.pause'
  const a=canClear&&cleared===key?{lv:'',k:'a.none'}:liveRaw
  const onAlarmBtn=()=>{
    unlockAudio()
    if(ringing){stopAlarm();setSilencedKey(alarmKey);return}
    if(muted){setSoundMuted(false);setMuted(false);playAlarm()}
    else{playAlarm()}
  }
  const onToggleMute=()=>{
    const next=!muted
    setSoundMuted(next);setMuted(next)
    if(!next){unlockAudio();playAlarm()}
  }
  return <div style={{margin:'14px 0'}} role="status" aria-live="polite"><AnimatePresence mode="wait" initial={false}>
    <motion.div key={a.lv+a.k} className={'al '+a.lv} style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12}}
      initial={{opacity:0,y:-8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} transition={{duration:.2}}>
      <span>{t(a.k,a.p)}</span>
      <div style={{display:'flex',alignItems:'center',gap:8,flexShrink:0}}>
        {canClear&&cleared!==key&&<button type="button" className="b sm" onClick={()=>{stopAlarm();setSilencedKey(alarmKey);setCleared(key)}}>{t('clr')}</button>}
        {ringing
          ?<button type="button" className="b stop sm" onClick={onAlarmBtn} title={t('al.stop')}><Icon n="bellOff" className="ic"/>{t('al.stop')}</button>
          :<><button type="button" className="b sm" onClick={onAlarmBtn} title={t('al.test')}><Icon n="bell" className="ic"/>{t('al.btn')}</button><button type="button" className="b sm" onClick={onToggleMute} title={t(muted?'al.unmute':'al.mute')} aria-label={t(muted?'al.unmute':'al.mute')}><Icon n={muted?'bellOff':'bell'} className="ic"/></button></>}
      </div>
    </motion.div>
  </AnimatePresence></div>
}
