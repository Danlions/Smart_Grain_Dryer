import Card from '../components/Card'
import Toggle from '../components/Toggle'
import Title from '../components/Title'
import {Live} from '../components/Icon'
import {f0} from '../lib/format'
import {useT} from '../lib/i18n'
import {isStale,predWOf} from '../lib/sim'
export default function Controls({S,act}){
  const t=useT(),ok=!isStale(S),auto=S.mode==='auto',lock=auto
  const pw=predWOf(S)
  return <Card cls="s4" label={t('c.mode')} delay={.08}>
    <Title icon="sliders" tone="var(--grn)">{t('c.mode')}</Title>
    <div className="seg"><Toggle on={auto} disabled={auto||S.ro} onClick={()=>act('mode','auto')}>{t('c.auto')}</Toggle><Toggle on={!auto} disabled={!auto||S.ro} onClick={()=>act('mode','manual')}>{t('c.man')}</Toggle></div>
    <p className="mut" style={{marginBottom:12}}>{t(auto?'c.ha':'c.hm')}</p>
    <Title icon="power" tone="var(--s3)">{t('c.act')}</Title>
    {['h','f','d','v'].map(k=><div className="sw" key={k}><span className="hi" style={{gap:8}}><Live k={k} on={S[k]}/><span>{t('act.'+k)}{k==='d'&&<span className="mut"> {S.live?Math.round(S.rpm||0):S.d?'30':'0'} rpm</span>}</span></span>
      <Toggle on={S[k]} disabled={(k!=='v'&&lock)||S.ro} onClick={()=>act('toggle',k)}>{t(k==='v'?(S[k]?'v.on':'v.off'):(S[k]?'on1':'off1'))}</Toggle></div>)}
    <Title icon="weight" tone="var(--gold2)" style={{marginTop:18}}>{t('c.rec')}</Title>
    <p className={'big'+(ok?'':' inv')} style={{fontSize:44}}>{!ok?t('inv'):S.active&&pw!=null?f0(pw)+' g':'—'}</p>
    <p className="mut" style={{marginTop:6}}>{t('c.note')}</p>
  </Card>
}
