import Toggle from '../components/Toggle'
import {Badge} from '../components/Title'
import {useT} from '../lib/i18n'
export default function Scenarios({S,act}){
  const t=useT()
  return <details><summary><Badge icon="flask" tone="var(--amb)"/>{t('x.s')}</summary>
    <div className="sc"><Toggle on={S.off} onClick={()=>act('conn')}>{t('x.c')}</Toggle><Toggle on={S.bad} onClick={()=>act('sensor')}>{t('x.b')}</Toggle>
      <Toggle onClick={()=>act('over')}>{t('x.o')}</Toggle><Toggle onClick={()=>act('reset')}>{t('x.r')}</Toggle></div>
    <p className="mut">{t('x.n')}</p></details>
}
