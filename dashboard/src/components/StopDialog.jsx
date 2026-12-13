import {useRef,useState} from 'react'
import Icon from './Icon'
import useModal from '../lib/useModal'
import {useT} from '../lib/i18n'
import {f1} from '../lib/format'
import {playSuccess,playTap,playWarn} from '../lib/sound'
// Konfirmasi hentikan sesi, pola sama dengan StartDialog (<dialog> bawaan: fokus terkunci, Esc/klik latar menutup).
// Tombol Batal ada di urutan pertama sehingga itu yang terfokus lebih dulu; menghentikan sesi tidak bisa dibatalkan.
export default function StopDialog({open,onClose,onStop,onPause,S,done,m}){
  const t=useT(),ref=useRef(),[ew,setEw]=useState('')
  useModal(ref,open,()=>setEw(''))
  const ev=parseFloat(String(ew).replace(',','.'))
  const ewOk=ew.trim()===''||(Number.isFinite(ev)&&ev>0)
  const endW=ew.trim()===''?null:ev
  return <dialog ref={ref} className="dlg" onCancel={e=>{e.preventDefault();onClose()}} onClose={onClose} onClick={e=>e.target===ref.current&&onClose()} aria-labelledby="sdt">
    <div className="dh"><span className="ib" style={{'--tn':'#ff8a7d'}}><Icon n="power"/></span><h2 id="sdt">{t(done?'sd.tf':'sd.t',{id:S.cur.id})}</h2></div>
    <p>{t(done?'sd.md':'sd.m')}</p>
    <dl className="kv"><div><dt>{t('sd.k1')}</dt><dd>{f1(m??S.M)}%</dd></div><div><dt>{t('sd.k2')}</dt><dd>14%</dd></div><div><dt>{t('sd.k3')}</dt><dd>{f1(S.t/60)} {t('u.hr')}</dd></div></dl>
    <label htmlFor="sd-ew">{t('ew.l')}</label>
    <input id="sd-ew" className={'in'+(ewOk?'':' er')} inputMode="decimal" placeholder={t('ew.opt')} value={ew} onChange={e=>setEw(e.target.value)}/>
    <div className="sc"><button type="button" className="b" onClick={()=>{playTap();onClose()}}>{t('ss.no')}</button>{!done&&onPause&&<button type="button" className="b gold" onClick={()=>{playWarn();onPause();onClose()}}>{t('ss.pse')}</button>}<button type="button" className={'b '+(done?'go':'stop')} disabled={!ewOk} onClick={()=>{done?playSuccess():playWarn();onStop(endW);onClose()}}>{t(done?'ss.finNow':'ss.stp')}</button></div>
  </dialog>
}
