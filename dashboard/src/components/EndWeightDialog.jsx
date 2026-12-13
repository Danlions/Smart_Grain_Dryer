import {useRef,useState} from 'react'
import Icon from './Icon'
import useModal from '../lib/useModal'
import {useT} from '../lib/i18n'
import {playSuccess,playTap} from '../lib/sound'

export default function EndWeightDialog({session,onClose,onSave}){
  const t=useT(),ref=useRef(),[w,setW]=useState('')
  useModal(ref,Boolean(session),()=>{setW(session?.we>0?String(Math.round(session.we*10)/10):'')})
  const v=parseFloat(String(w).replace(',','.'))
  const ok=w.trim()===''||(Number.isFinite(v)&&v>0)
  return <dialog ref={ref} className="dlg" onCancel={e=>{e.preventDefault();onClose()}} onClose={onClose} onClick={e=>e.target===ref.current&&onClose()} aria-labelledby="ewt">
    <form onSubmit={e=>{e.preventDefault();if(!ok||!session)return;playSuccess();onSave(session.id,w.trim()===''?null:v);onClose()}}>
      <div className="dh"><span className="ib" style={{'--tn':'var(--gold)'}}><Icon n="weight"/></span><h2 id="ewt">{session?t('ew.t',{id:session.id}):''}</h2></div>
      <p className="mut">{t('ew.m')}</p>
      <label htmlFor="few">{t('ew.l')}</label>
      <input id="few" className={'in'+(ok?'':' er')} inputMode="decimal" placeholder={t('ew.p')} value={w} onChange={e=>setW(e.target.value)}/>
      <div className="sc" style={{marginTop:16}}>
        <button type="button" className="b" onClick={()=>{playTap();onClose()}}>{t('ss.no')}</button>
        <button type="submit" className="b go" disabled={!ok}>{t('ew.sv')}</button>
      </div>
    </form>
  </dialog>
}
