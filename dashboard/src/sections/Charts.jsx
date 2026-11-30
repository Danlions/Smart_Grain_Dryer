import Card from '../components/Card'
import Title from '../components/Title'
import LineChart from '../components/LineChart'
import LineKey from '../components/LineKey'
import {useT} from '../lib/i18n'
import {LIM,hist} from '../lib/sim'
export default function Charts({S}){
  const t=useT(),x=Math.max(S.t,1),col=['var(--s1)','var(--s2)','var(--s3)'],da=['','6 4','2 4']
  return <>
    <Card cls="s4 m4" label={t('g.t')}><Title icon="thermo" tone="var(--heat)">{t('g.t')}</Title>
      <LineChart y0={20} y1={70} xmax={x} label={t('g.ta')} hl={[{v:LIM,c:'var(--heat)'}]}
        series={[0,1,2].map(i=>({d:S.H.map(p=>[p.t,!S.live&&i===2&&S.bad?null:p.T[i]]),c:col[i],da:da[i],w:2,name:t('g.'+(i+1)),unit:'°C'}))}/>
      <div className="lg">{[0,1,2].map(i=><LineKey key={i} c={col[i]} da={da[i]} w={2}>{t('g.'+(i+1))}</LineKey>)}<LineKey c="var(--heat)" da="5 4" w={2}>{t('g.lim')}</LineKey></div></Card>
    <Card cls="s4 m4" label={t('g.r')} delay={.08}><Title icon="cloud" tone="var(--hum)">{t('g.r')}</Title>
      <LineChart y0={20} y1={80} xmax={x} label={t('g.ra')} series={[{d:hist(S,p=>p.h),c:'var(--hum)',name:t('g.rn'),unit:'%'}]}/><div className="lg"><LineKey c="var(--hum)">{t('g.rn')}</LineKey></div></Card>
    <Card cls="s4 m4" label={t('g.w')} delay={.16}><Title icon="weight" tone="var(--s3)">{t('g.w')}</Title>
      <LineChart y0={S.cur?Math.floor(S.cur.wt/20)*20-20:0} y1={Math.ceil(S.w0/20)*20} xmax={x} label={t('g.wa')} series={[{d:hist(S,p=>p.w),c:'var(--s3)',name:t('wt'),unit:'g',dec:0}]}/><div className="lg"><LineKey c="var(--s3)">{t('g.wn')}</LineKey></div></Card>
  </>
}
