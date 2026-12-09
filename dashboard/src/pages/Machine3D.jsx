import {useState} from 'react'
import Card from '../components/Card'
import Dryer3D from '../components/Dryer3D'
import Icon from '../components/Icon'
import Title from '../components/Title'
import Toggle from '../components/Toggle'
import Controls from '../sections/Controls'
import SessionBar from '../sections/SessionBar'
import {useT} from '../lib/i18n'
// Halaman Prototype 3D mesin + kontrol sesi & aktuator.
export default function Machine3D({S,act}){
  const t=useT(),[rst,setRst]=useState(0),[showInfo,setShowInfo]=useState(false)
  return <div className="g">
    <SessionBar S={S} act={act}/>
    <Card cls="s8" label={t('m3.t')}>
      <div className="sh">
        <Title icon="cube" tone="var(--s1)">{t('m3.t')}</Title>
        <div className="ac2">
          <span className={'chip sm '+(S.h?'warn':'')}>{t('act.h')}: {t(S.h?'on1':'off1')}</span>
          <span className={'chip sm '+(S.f?'ok':'')}>{t('act.f')}: {t(S.f?'on1':'off1')}</span>
          <span className={'chip sm '+(S.d?'ok':'')}>{t('act.d')}: {t(S.d?'on1':'off1')}</span>
          <Toggle className="b sm" on={showInfo} onClick={()=>setShowInfo(v=>!v)}><Icon n="info" className="ic"/>{t('m3.info')}</Toggle>
          <Toggle className="b sm" onClick={()=>setRst(x=>x+1)}>{t('m3.rst')}</Toggle>
        </div>
      </div>
      <Dryer3D S={S} resetSig={rst} showInfo={showInfo}/>
      <p className="mut" style={{marginTop:10}}>{t('m3.hint')}</p>
    </Card>
    <Controls S={S} act={act}/>
  </div>
}
