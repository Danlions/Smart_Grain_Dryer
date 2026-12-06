import Card from '../components/Card'
import Title from '../components/Title'
import {useT} from '../lib/i18n'
import {sensors} from '../lib/sim'
import {f1} from '../lib/format'
export default function Sensors({S}){
  const t=useT(),s=S.live?{T:S.sT,R:S.sR}:sensors(S)
  return <Card cls="s6" label={t('s.t')}><Title icon="chip" tone="var(--s1)">{t('s.t')}</Title><p className="mut" style={{marginBottom:6}}>{t('s.d')}</p>
    <table className="tb"><thead><tr><th>{t('s.s')}</th><th>{t('s.te')}</th><th>{t('s.h')}</th></tr></thead><tbody>
      {[0,1,2].map(i=>{
        const badSim=(i===0&&S.bad1)||(i===1&&S.bad2)||(i===2&&S.bad)
        const empty=S.live&&S.H.length===0&&s.T[i]==null&&s.R[i]==null
        const x=S.live?!empty&&(s.T[i]==null||s.R[i]==null):badSim
        return <tr key={i}><td>SHT31 #{i+1}</td><td style={x?{color:'var(--amb)'}:null}>{empty?'—':x?t('inv'):f1(s.T[i])+' °C'}</td><td>{empty||x?'—':Math.round(s.R[i])+' %'}</td></tr>
      })}
    </tbody></table></Card>
}
