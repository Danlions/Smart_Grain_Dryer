import {useRef} from 'react'
import Icon from './Icon'
import useModal from '../lib/useModal'
import {useT} from '../lib/i18n'
// Konfirmasi hapus data live monitoring (readings/LIVE).
export default function ClearDialog({open,onClose,onClearLive,hasLive}){
  const t=useT(),ref=useRef()
  useModal(ref,open)
  return <dialog ref={ref} className="dlg" onCancel={e=>{e.preventDefault();onClose()}} onClose={onClose} onClick={e=>e.target===ref.current&&onClose()} aria-labelledby="cdt">
    <div className="dh"><span className="ib" style={{'--tn':'var(--gold)'}}><Icon n="trash"/></span><h2 id="cdt">{t('cd.t')}</h2></div>
    <p>{t('cd.m')}</p>
    <div className="sc" style={{marginTop:16}}>
      <button type="button" className="b" onClick={onClose}>{t('ss.no')}</button>
      <button type="button" className="b gold" disabled={!hasLive} onClick={()=>{onClearLive();onClose()}}><Icon n="trash" className="ic"/>{t('cd.lv')}</button>
    </div>
  </dialog>
}
