import {useRef} from 'react'
import Icon from './Icon'
import useModal from '../lib/useModal'
import {useT} from '../lib/i18n'
// Konfirmasi hapus data: pilihan tombol kuning untuk Clear live session, tombol merah untuk Clear sesi sebenarnya, dan Batal.
export default function ClearDialog({open,onClose,onClearLive,onClearAll,hasLive,hasSess}){
  const t=useT(),ref=useRef()
  useModal(ref,open)
  return <dialog ref={ref} className="dlg" onCancel={e=>{e.preventDefault();onClose()}} onClose={onClose} onClick={e=>e.target===ref.current&&onClose()} aria-labelledby="cdt">
    <div className="dh"><span className="ib" style={{'--tn':'var(--gold)'}}><Icon n="trash"/></span><h2 id="cdt">{t('cd.t')}</h2></div>
    <p>{t('cd.m')}</p>
    <div className="sc" style={{marginTop:16}}>
      <button type="button" className="b" onClick={onClose}>{t('ss.no')}</button>
      <button type="button" className="b gold" disabled={!hasLive} onClick={()=>{onClearLive();onClose()}}><Icon n="trash" width="16" height="16" style={{marginRight:6}}/>{t('cd.lv')}</button>
      <button type="button" className="b stop" disabled={!hasSess} onClick={()=>{onClearAll();onClose()}}><Icon n="trash" width="16" height="16" style={{marginRight:6}}/>{t('cd.al')}</button>
    </div>
  </dialog>
}
