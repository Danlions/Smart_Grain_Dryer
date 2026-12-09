import {useState} from 'react'
import Card from '../components/Card'
import Title from '../components/Title'
import Toggle from '../components/Toggle'
import StartDialog from '../components/StartDialog'
import StopDialog from '../components/StopDialog'
import ClearDialog from '../components/ClearDialog'
import Icon from '../components/Icon'
import {f0,f1} from '../lib/format'
import {useT} from '../lib/i18n'
import {nextOf} from '../lib/weigh'
export default function SessionBar({S,act}){
  const t=useT(),c=S.cur,[dlg,setDlg]=useState(false),[stopDlg,setStopDlg]=useState(false),[clrDlg,setClrDlg]=useState(false)
  const noSession=!c||c.st==='none',nx=noSession?null:nextOf(c),fin=c?.st==='run'&&nx?.k==='done'
  const hasLive=Boolean(S.hasLive||(!S.active&&S.H.length>0)),hasSess=Boolean(S.ss.length>0||!noSession||S.log.length>0)
  const st=noSession?['ss.none','']:{run:['ss.run','ok'],done:['ss.done','ok'],stop:['ss.stop','warn']}[c.st]||['ss.none','']
  return <><Card cls="s12" label={t('ss.t',{id:noSession?'—':c.id})}>
    <div className="sb"><div><Title icon="layers" tone="var(--grn)" style={{margin:0}}>{t('ss.t',{id:noSession?'—':c.id})} <span className={'chip '+st[1]}>{t(st[0])}</span></Title><p className="mut">{noSession?t('ss.nb'):t('ss.b',{b:c.batch})}</p></div>
      {!noSession&&<div className="stats"><div><span className="mut">{t('ss.m0')}</span><b>{f1(c.m0)}%</b></div><div><span className="mut">{t('ss.w0')}</span><b>{f0(c.w0)} g</b></div><div><span className="mut">{t('ss.wt')}</span><b>{f0(c.wt)} g</b></div></div>}
      <div className="sc" style={{alignItems:'center'}}>
        {!noSession&&S.active&&<Toggle className={'b '+(fin?'go':'gold')} onClick={()=>setStopDlg(true)}>{t(fin?'ss.fin':'ss.end')}</Toggle>}
        {!S.active&&(hasLive||hasSess)&&<Toggle className="b" title={t('ss.clrh')} onClick={()=>setClrDlg(true)}><Icon n="trash" width="16" height="16" style={{marginRight:6}}/>{t('ss.clr')}</Toggle>}
        <Toggle className="b go" disabled={S.active} title={S.active?t('ss.hint'):undefined} onClick={()=>setDlg(true)}>{t('ss.new')}</Toggle></div></div>
    {!noSession&&S.active&&<p className="mut" style={{marginTop:8}}>{t('ss.hint')}</p>}</Card>
    {!noSession&&<StopDialog open={stopDlg&&S.active} S={S} done={fin} m={fin?nx.m:null} onClose={()=>setStopDlg(false)} onStop={()=>act('stop',{done:fin})}/>}
    <ClearDialog open={clrDlg&&!S.active} onClose={()=>setClrDlg(false)} onClearLive={()=>act('clear_live')} onClearAll={()=>act('clear')} hasLive={hasLive} hasSess={hasSess}/>
    <StartDialog open={dlg} n={S.ss.length} w={S.live?S.lastW:undefined} m={S.live?S.lastM:S.simM} onClose={()=>setDlg(false)} onStart={a=>act('start',a)}/></>
}
