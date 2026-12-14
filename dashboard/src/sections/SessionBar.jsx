import {useEffect,useState} from 'react'
import Card from '../components/Card'
import Title from '../components/Title'
import Toggle from '../components/Toggle'
import StartDialog from '../components/StartDialog'
import StopDialog from '../components/StopDialog'
import ClearDialog from '../components/ClearDialog'
import EndWeightDialog from '../components/EndWeightDialog'
import Icon from '../components/Icon'
import {f0,f1} from '../lib/format'
import {useT} from '../lib/i18n'
import {nextOf} from '../lib/weigh'
export default function SessionBar({S,act}){
  const t=useT(),c=S.cur,[dlg,setDlg]=useState(false),[stopMode,setStopMode]=useState(null),[clrDlg,setClrDlg]=useState(false),[ewSess,setEwSess]=useState(null)
  const isLive=c?.st==='live',noSession=!c||c.st==='none'||isLive,nx=noSession?null:nextOf(c),fin=c?.st==='run'&&nx?.k==='done'
  const paused=!S.active?[...S.ss].reverse().find(s=>s.st==='pause')||null:null
  const disp=!noSession?c:paused,hasDisp=Boolean(disp)
  const hasLive=Boolean(S.hasLive||(!S.active&&S.H.length>0))
  const canEditEw=hasDisp&&!S.ro&&(disp.st==='done'||disp.st==='stop')
  useEffect(()=>{
    if(!dlg)return
    act('watch_scale',true)
    act('drum_prep',true)
    return()=>{act('watch_scale',false);act('drum_prep',false)}
  },[dlg])
  return <><Card cls="s12" label={t('ss.t',{id:hasDisp?disp.id:'—'})}>
    <div className="sb"><div><Title icon="layers" tone="var(--grn)" style={{margin:0}}>{t('ss.t',{id:hasDisp?disp.id:'—'})}</Title><p className="mut">{hasDisp?t('ss.b',{b:disp.batch}):t('ss.nb')}</p></div>
      {hasDisp&&<div className="stats">
        <div><span className="mut">{t('ss.m0')}</span><b>{f1(disp.m0)}%</b></div>
        <div><span className="mut">{t('ss.w0')}</span><b>{f0(disp.w0)} g</b></div>
        <div><span className="mut">{t('ss.wt')}</span><b>{disp.wt>0?f0(disp.wt)+' g':'—'}</b></div>
        <div><span className="mut">{t('ss.we')}</span><b style={{display:'inline-flex',alignItems:'center',gap:6}}>{disp.we>0?f0(disp.we)+' g':'—'}{canEditEw&&<button type="button" className="b sm" style={{minHeight:26,padding:'0 8px'}} title={t('ew.ed')} aria-label={t('ew.ed')} onClick={()=>setEwSess(disp)}><Icon n="edit" className="ic"/></button>}</b></div>
      </div>}
      {!S.ro&&<div className="sc" style={{alignItems:'center'}}>
        {!noSession&&S.active&&<Toggle className="b gold" onClick={()=>setStopMode('pause')}>{t('ss.end')}</Toggle>}
        {!S.active&&paused&&<><Toggle className="b go" sound="ok" onClick={()=>act('resume',paused.id)}>{t('ss.res')}</Toggle><Toggle className="b stop" sound="warn" onClick={()=>act('stop_paused',paused.id)}>{t('ss.stp')}</Toggle></>}
        {!S.active&&!paused&&hasLive&&<Toggle className="b stop" title={t('ss.clrh')} onClick={()=>setClrDlg(true)}><Icon n="trash" className="ic"/>{t('ss.clr')}</Toggle>}
        {S.active
          ?<Toggle className="b go" onClick={()=>setStopMode('finish')}>{t('ss.finNow')}</Toggle>
          :!paused&&<Toggle className="b go" onClick={()=>setDlg(true)}>{t('ss.new')}</Toggle>}</div>}</div>
    {!noSession&&S.active&&<p className="mut" style={{marginTop:8}}>{t('ss.hint')}</p>}</Card>
    {!noSession&&<StopDialog open={Boolean(stopMode)&&S.active} S={S} done={stopMode==='finish'} m={fin?nx.m:null} onClose={()=>setStopMode(null)} onPause={()=>act('pause')} onStop={()=>act('stop',{done:stopMode==='finish'})}/>}
    <ClearDialog open={clrDlg&&!S.active&&!paused} onClose={()=>setClrDlg(false)} onClearLive={()=>act('clear_live')} hasLive={hasLive}/>
    <EndWeightDialog session={ewSess} onClose={()=>setEwSess(null)} onSave={(id,w)=>act('set_end_weight',{id,w})}/>
    <StartDialog open={dlg} n={S.ss.length} scaleW={S.live?S.scaleW:undefined} m={S.live?S.lastM:S.simM} onClose={()=>setDlg(false)} onValve={on=>act('valve',on)} onTare={()=>act('tare')} onStart={a=>act('start',a)}/></>
}
