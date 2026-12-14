import {useRef,useState} from 'react'
import Icon from './Icon'
import useModal from '../lib/useModal'
import {useT} from '../lib/i18n'
import {f0} from '../lib/format'
import {pad} from '../lib/sim'
import {playSuccess,playTap,playWarn} from '../lib/sound'
const MAX_SCOOP=250,MAX_TOTAL=1000
// <dialog> bawaan browser: fokus terkunci di dalam dan tombol Esc menutup, tanpa kode tambahan.
export default function StartDialog({open,onClose,onStart,onValve,onTare,n,scaleW,m:ml}){
  const t=useT(),ref=useRef(),[step,setStep]=useState(1),[b,setB]=useState(''),[m,setM]=useState(''),[manW,setManW]=useState(''),[parts,setParts]=useState([])
  useModal(ref,open,()=>{setStep(1);setB('B'+pad(n+1));setM(ml!=null?String(Math.round(ml*10)/10):'');setManW('');setParts([])})
  const mv=parseFloat(String(m).replace(',','.')),badM=m!==''&&!(mv>=10&&mv<=35),ok1=mv>=10&&mv<=35&&b.trim()
  const hasScale=scaleW!=null
  const liveScoop=hasScale?Math.round(scaleW):0
  const overMax=hasScale&&liveScoop>MAX_SCOOP
  const manVal=parseFloat(String(manW).replace(',','.'))
  const manNum=Number.isFinite(manVal)&&manVal>0?Math.round(manVal):0
  const manOverMax=manNum>MAX_SCOOP
  const partsTotal=parts.reduce((s,x)=>s+x,0)
  const canAddScale=hasScale&&liveScoop>0&&!overMax&&(partsTotal+liveScoop<=MAX_TOTAL)
  const canAddManual=manNum>0&&!manOverMax&&(partsTotal+manNum<=MAX_TOTAL)
  const totalW=parts.length>0?partsTotal:(manOverMax?0:manNum)
  const overTotal=(hasScale&&liveScoop>0&&!overMax&&partsTotal+liveScoop>MAX_TOTAL)||(manNum>0&&!manOverMax&&partsTotal+manNum>MAX_TOTAL)||partsTotal>MAX_TOTAL
  const addScale=()=>{if(!canAddScale)return;playTap();setParts(p=>[...p,liveScoop]);onValve&&onValve(true)}
  const addManual=()=>{if(!canAddManual)return;playTap();setParts(p=>[...p,manNum]);setManW('');onValve&&onValve(true)}
  const resetAll=()=>{playWarn();setParts([]);setManW('');onValve&&onValve(false);onTare&&onTare()}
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
      :<form onSubmit={e=>{e.preventDefault();if(totalW>0&&totalW<=MAX_TOTAL){playSuccess();onStart({batch:b.trim(),m0:mv,w0:totalW});onClose()}}}>
        <div className="dh"><span className="ib" style={{'--tn':'var(--grn)'}}><Icon n="weight"/></span><h2>{t('d.wt')}</h2></div>
        <p className="mut">{t('d.wm250')}</p>
        {hasScale&&<>
          <label htmlFor="flc">{t('d.lc')}</label>
          <div style={{display:'flex',alignItems:'center',gap:8}}>
            <input id="flc" className={'in'+(overMax?' er':'')} style={{flex:1}} value={f0(liveScoop)+' g'} readOnly/>
            <button type="button" className="b gold" style={{minWidth:48,padding:'0 16px',fontSize:20,fontWeight:700}} disabled={!canAddScale} onClick={addScale} title={t('d.add')} aria-label={t('d.add')}>+</button>
          </div>
          {overMax&&<p className="er-t" style={{marginTop:6}}>{t('d.over250')}</p>}
        </>}
        <label htmlFor="fw">{t('d.wman')}</label>
        <div style={{display:'flex',alignItems:'center',gap:8}}>
          <input id="fw" className={'in'+(manOverMax?' er':'')} style={{flex:1}} value={manW} onChange={e=>setManW(e.target.value)} inputMode="decimal" placeholder={t('d.wph')}/>
          <button type="button" className="b gold" style={{minWidth:48,padding:'0 16px',fontSize:20,fontWeight:700}} disabled={!canAddManual} onClick={addManual} title={t('d.add')} aria-label={t('d.add')}>+</button>
        </div>
        {manOverMax&&<p className="er-t" style={{marginTop:6}}>{t('d.over250')}</p>}
        <div style={{marginTop:12,padding:'10px 12px',borderRadius:12,background:'rgba(255,255,255,.06)',border:'1px solid var(--ln)'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8}}>
            <span className="mut">{t('d.wtot')}</span>
            <div style={{display:'flex',alignItems:'center',gap:8}}>
              <b style={{fontSize:20}}>{f0(totalW)} g</b>
              <button type="button" className="b stop sm" style={{minHeight:28,padding:'0 10px'}} onClick={resetAll}>{t('d.reset')}</button>
            </div>
          </div>
          {parts.length>0&&<div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginTop:6,gap:8}}>
            <span className="mut" style={{fontSize:12}}>{parts.map(x=>f0(x)+' g').join(' + ')}</span>
            <button type="button" className="b sm" style={{minHeight:26,padding:'0 8px'}} onClick={()=>{playTap();setParts(p=>p.slice(0,-1))}}>{t('d.undo')}</button>
          </div>}
          {overTotal&&<p className="er-t" style={{marginTop:6}}>{t('d.over1kg')}</p>}
        </div>
        <div className="sc" style={{marginTop:16}}>
          <button type="button" className="b" onClick={()=>{playTap();setStep(1)}}>{t('d.back')}</button>
          <button type="submit" className="b go" disabled={totalW<=0||totalW>MAX_TOTAL}>{t('d.ok')}</button>
        </div>
      </form>}
  </dialog>
}
