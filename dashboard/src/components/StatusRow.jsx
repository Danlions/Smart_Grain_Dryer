import Toggle from './Toggle'
import {useT} from '../lib/i18n'
import {isStale} from '../lib/sim'
const LiveIcon=()=><svg className="lvi" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="2.6" fill="currentColor"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
// Baris chip status (pengeringan, koneksi ESP32, tanda simulasi).
export default function StatusRow({S}){
  const t=useT(),stale=isStale(S)
  const st=S.stopped?['st.stop','warn']:S.paused?['st.pause','warn']:S.done?['st.done','ok']:S.ov?['st.over','bad']:S.h?['st.dry','ok']:['st.hoff','warn']
  const paused=!S.active?[...S.ss].reverse().find(s=>s.st==='pause')||null:null
  return <div className="chips"><span className={'chip '+st[1]}>{t('st',{s:t(st[0])})}</span><span className={'chip '+(stale||S.err?'bad':'')}>{S.err?t('er'):t(stale?(S.age>=9999?'off0':'off'):'on')}</span>
    {S.live?<><span className="chip lv"><LiveIcon/>{t('live')}</span>{S.active&&S.cur?.st==='run'?<span className="chip ok">{t('ss.t',{id:S.cur.id})} · {t('ss.run')}</span>:paused?<span className="chip warn">{t('ss.t',{id:paused.id})} · {t('ss.pause')}</span>:<span className="chip">{t('ss.none')}</span>}{S.ro&&<span className="chip warn">{t('ro')}</span>}<Toggle className="b sm gold" style={{marginLeft:'auto'}} onClick={S.logout}>{t('lo')}</Toggle></>:<><span className="chip">{t('sim')}</span>{S.back&&<Toggle className="b sm gold" style={{marginLeft:'auto'}} onClick={S.back}>{t('bk')}</Toggle>}</>}</div>
}