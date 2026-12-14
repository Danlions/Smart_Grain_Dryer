import {useRef,useState} from 'react'
import Icon from './Icon'
import useModal from '../lib/useModal'
import {useT} from '../lib/i18n'
import {f0} from '../lib/format'
import {pad} from '../lib/sim'
import {playSuccess,playTap} from '../lib/sound'
const MAX_SCOOP=250
// <dialog> bawaan browser: fokus terkunci di dalam dan tombol Esc menutup, tanpa kode tambahan.
export default function StartDialog({open,onClose,onStart,n,scaleW,m:ml}){
  const t=useT(),ref=useRef(),[step,setStep]=useState(1),[b,setB]=useState(''),[m,setM]=useState(''),[manW,setManW]=useState(''),[parts,setParts]=useState([])
  useModal(ref,open,()=>{setStep(1);setB('B'+pad(n+1));setM(ml!=null?String(Math.round(ml*10)/10):'');setManW(scaleW===undefined?'250':'');setParts([])})
  const mv=parseFloat(String(m).replace(',','.')),badM=m!==''&&!(mv>=10&&mv<=35),ok1=mv>=10&&mv<=35&&b.trim()
  const hasScale=scaleW!=null
  const liveScoop=hasScale?Math.round(scaleW):null
  const manVal=parseFloat(String(manW).replace(',','.'))
  const scoop=hasScale?liveScoop:(Number.isFinite(manVal)?Math.round(manVal):0)
  const overMax=scoop>MAX_SCOOP
  const canAdd=scoop>0&&!overMax
  const totalW=parts.reduce((s,x)=>s+x,0)
  const addPart=()=>{if(!canAdd)return;playTap();setParts(p=>[...p,scoop]);if(!hasScale)setManW('')}
  return <dialog ref={ref} className="dlg" onCancel={e=>{e.preventDefault();onClose()}} onClose={onClose} onClick={e=>e.target===ref.current&&onClose()}>
    {step===1
      ?<form onSubmit={e=>{e.preventDefault();if(ok1){playTap();setStep(2)}}}>
        <div className="dh"><span className="ib" style={{'--tn':'var(--grn)'}}><Icon n="layers"/></span><h2>{t('d.t')}</h2></div>
        <label htmlFor="fb">{t('d.b')}</label><input id="fb" className="in" value={b} onChange={e=>setB(e.target.value)} required/>
        <label htmlFor="fm">{t('d.m')}</label><input id="fm" className={'in'+(badM?' er':'')} aria-invalid={badM} inputMode="decimal" value={m} onChange={e=>setM(e.target.value)} aria-describedby="fmh" required/>
        <p className={badM?'er-t':'mut'} id="fmh">{t(badM?'d.mh':ml!=null?'d.ma':ml===null?'d.mn':'d.mh')}</p>
        <p style={{margin:'12px 0',fontWeight:600}}>{t('d.twEmpty')}</p>
        <div className="sc"><button type="button" className="b" onClick={()=>{playTap();onClose()}}>{t('ss.no')}</button><button type="submit" className="b go" disabled={!ok1}>{t('d.go')}</button></div>
      </form>
      :<form onSubmit={e=>{e.preventDefault();if(totalW>0){playSuccess();onStart({batch:b.trim(),m0:mv,w0:totalW});onClose()}}}>
        <div className="dh"><span className="ib" style={{'--tn':'var(--grn)'}}><Icon n="weight"/></span><h2>{t('d.wt')}</h2></div>
        <p className="mut">{t('d.wm250')}</p>
        <div style={{display:'flex',alignItems:'center',gap:8,marginTop:12}}>
          {hasScale
            ?<div className="in" style={{display:'flex',alignItems:'center',justifyContent:'space-between',flex:1}}><span>{t('d.lc')}</span><b>{f0(liveScoop)} g</b></div>
            :<input id="fw" className={'in'+(overMax?' er':'')} style={{flex:1}} value={manW} onChange={e=>setManW(e.target.value)} inputMode="decimal" placeholder={t('d.wph')} aria-label={t('d.w')}/>}
          <button type="button" className="b gold" style={{minWidth:48,padding:'0 16px',fontSize:20,fontWeight:700}} disabled={!canAdd} onClick={addPart} title={t('d.add')} aria-label={t('d.add')}>+</button>
        </div>
        {overMax&&<p className="er-t" style={{marginTop:6}}>{t('d.over250')}</p>}
        <div style={{marginTop:12,padding:'10px 12px',borderRadius:12,background:'rgba(255,255,255,.06)',border:'1px solid var(--ln)'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <span className="mut">{t('d.wtot')}</span>
            <b style={{fontSize:20}}>{f0(totalW)} g</b>
          </div>
          {parts.length>0&&<div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginTop:6,gap:8}}>
            <span className="mut" style={{fontSize:12}}>{parts.map(x=>f0(x)+' g').join(' + ')}</span>
            <button type="button" className="b sm" style={{minHeight:26,padding:'0 8px'}} onClick={()=>{playTap();setParts(p=>p.slice(0,-1))}}>{t('d.undo')}</button>
          </div>}
        </div>
        <div className="sc" style={{marginTop:16}}>
          <button type="button" className="b" onClick={()=>{playTap();setStep(1)}}>{t('d.back')}</button>
          <button type="submit" className="b go" disabled={totalW<=0}>{t('d.ok')}</button>
        </div>
      </form>}
  </dialog>
}
