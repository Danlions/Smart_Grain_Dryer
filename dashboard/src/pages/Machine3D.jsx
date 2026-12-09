import {useState} from 'react'
import Card from '../components/Card'
import Dryer3D from '../components/Dryer3D'
import Title from '../components/Title'
import Toggle from '../components/Toggle'
import Controls from '../sections/Controls'
import {useT} from '../lib/i18n'
// Halaman Model 3D mesin + kendali aktuator di sebelahnya.
export default function Machine3D({S,act}){
  const t=useT(),[rst,setRst]=useState(0)
  return <div className="g">
    <Card cls="s8" label={t('m3.t')}>
      <div className="sh">
        <Title icon="cube" tone="var(--s1)">{t('m3.t')}</Title>
        <div className="ac2">
          <span className={'chip sm '+(S.h?'warn':'')}>{t('act.h')}: {t(S.h?'on1':'off1')}</span>
          <span className={'chip sm '+(S.f?'ok':'')}>{t('act.f')}: {t(S.f?'on1':'off1')}</span>
          <span className={'chip sm '+(S.d?'ok':'')}>{t('act.d')}: {t(S.d?'on1':'off1')}</span>
          <Toggle className="b sm" onClick={()=>setRst(x=>x+1)}>{t('m3.rst')}</Toggle>
        </div>
      </div>
      <Dryer3D S={S} resetSig={rst}/>
      <p className="mut" style={{marginTop:10}}>{t('m3.hint')}</p>
    </Card>
    <Controls S={S} act={act}/>
  </div>
}
