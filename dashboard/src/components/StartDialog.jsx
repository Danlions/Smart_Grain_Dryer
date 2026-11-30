import {useRef,useState} from 'react'
import Icon from './Icon'
import useModal from '../lib/useModal'
import {useT} from '../lib/i18n'
import {f0} from '../lib/format'
import {pad,targetW} from '../lib/sim'
// <dialog> bawaan browser: fokus terkunci di dalam dan tombol Esc menutup, tanpa kode tambahan.
export default function StartDialog({open,onClose,onStart,n,w:wl,m:ml}){
  const t=useT(),ref=useRef(),[b,setB]=useState(''),[m,setM]=useState(''),[w,setW]=useState(()=>wl??1400+Math.round(Math.random()*60))
  useModal(ref,open,()=>{setB('B'+pad(n+1));setM(ml!=null?String(Math.round(ml*10)/10):'');;setW(wl===undefined?1400+Math.round(Math.random()*60):wl==null?'':Math.round(wl))})
  const mv=parseFloat(String(m).replace(',','.')),wv=parseFloat(String(w).replace(',','.')),badM=m!==''&&!(mv>=15&&mv<=40),ok=mv>=15&&mv<=40&&b.trim()&&wv>0
  return <dialog ref={ref} className="dlg" onCancel={e=>{e.preventDefault();onClose()}} onClose={onClose} onClick={e=>e.target===ref.current&&onClose()}>
    <form onSubmit={e=>{e.preventDefault();if(ok){onStart({batch:b.trim(),m0:mv,w0:wv});onClose()}}}>
      <div className="dh"><span className="ib" style={{'--tn':'var(--grn)'}}><Icon n="layers"/></span><h2>{t('d.t')}</h2></div>
      <label htmlFor="fb">{t('d.b')}</label><input id="fb" className="in" value={b} onChange={e=>setB(e.target.value)} required/>
      <label htmlFor="fm">{t('d.m')}</label><input id="fm" className={'in'+(badM?' er':'')} aria-invalid={badM} inputMode="decimal" value={m} onChange={e=>setM(e.target.value)} aria-describedby="fmh" required/>
      <p className={badM?'er-t':'mut'} id="fmh">{t(badM?'d.mh':ml!=null?'d.ma':ml===null?'d.mn':'d.mh')}</p>
      <label htmlFor="fw">{t('d.w')}</label><input id="fw" className="in" value={w} readOnly={wl!==null} onChange={e=>setW(e.target.value)} inputMode="decimal" aria-describedby="fwh"/>
      <p className="mut" id="fwh">{t(wl===null?'d.wm':'d.wh')}</p>
      <p style={{margin:'12px 0',fontWeight:600}}>{ok?t('d.tw',{w:f0(targetW(wv,mv))}):'—'}</p>
      <div className="sc"><button type="button" className="b" onClick={onClose}>{t('ss.no')}</button><button type="submit" className="b go" disabled={!ok}>{t('d.go')}</button></div>
    </form></dialog>
}
