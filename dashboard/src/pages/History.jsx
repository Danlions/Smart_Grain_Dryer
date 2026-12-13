import {useRef,useState} from 'react'
import {motion} from 'motion/react'
import Card from '../components/Card'
import Title from '../components/Title'
import Icon,{CsvIcon,CsvAllIcon,CsvRawIcon,CsvWeighIcon} from '../components/Icon'
import Toggle from '../components/Toggle'
import EndWeightDialog from '../components/EndWeightDialog'
import EventLog from '../sections/EventLog'
import {download,downloadAll,downloadLiveRaw,downloadWeigh} from '../lib/csv'
import {f0,f1} from '../lib/format'
import {useT} from '../lib/i18n'
import useModal from '../lib/useModal'
function DelDialog({s,onClose,onConfirm}){
  const t=useT(),ref=useRef()
  useModal(ref,Boolean(s))
  return <dialog ref={ref} className="dlg" onCancel={e=>{e.preventDefault();onClose()}} onClose={onClose} onClick={e=>e.target===ref.current&&onClose()} aria-labelledby="ddt">
    <div className="dh"><span className="ib" style={{'--tn':'#ff8a7d'}}><Icon n="trash"/></span><h2 id="ddt">{s?t('del.t',{id:s.id}):''}</h2></div>
    <p>{s?t('del.m',{id:s.id}):''}</p>
    <div className="sc" style={{marginTop:16}}>
      <button type="button" className="b" onClick={onClose}>{t('ss.no')}</button>
      <button type="button" className="b stop" onClick={()=>{if(s)onConfirm(s.id);onClose()}}><Icon n="trash" className="ic"/>{t('del.y')}</button>
    </div>
  </dialog>
}
// Daftar sesi: satu baris = satu sesi. Sesi + batch digabung di satu sel, angka rata kanan, status/training berupa lencana.
// Di layar sempit (<760px) tabel berubah jadi kartu; label tiap nilai diambil dari data-label.
export default function History({S,act}){
  const t=useT(),c=S.active?S.cur:S.ss[S.ss.length-1]||null,rows=[...S.ss].reverse(),[delS,setDelS]=useState(null),[ewS,setEwS]=useState(null)
  const ts=x=>x?Math.floor(x.getTime()/1000):null   // epoch detik, sama dengan skema database
  const db=c?{active_session:S.active?c.id:null,['sessions/'+c.id]:{status:c.st,batch_id:c.batch,initial_weight_g:c.w0,initial_moisture_pct:c.m0,target_moisture_pct:14,target_weight_g:c.wt??null,end_weight_g:c.we??null,mode:c.mode==='manual'?'manual':'automatic',start_time:ts(c.start),end_time:ts(c.end)}}:{active_session:null}
  // durasi: sesi berjalan = waktu sejauh ini, sesi lain = lama sampai selesai/dihentikan (detail sampai menit)
  const dur=s=>Math.max(0,Math.round(s.st==='run'?S.t:(s.tEnd??0))),mnt=m=>{const h=Math.floor(m/60),n=m%60;return h?<><span className="v">{h}</span><span className="u">{t('u.h')}</span> <span className="v">{n}</span><span className="u">{t('u.m')}</span></>:<><span className="v">{n}</span><span className="u">{t('u.m')}</span></>}
  const stt={run:['ss.run','ok'],pause:['ss.pause','warn'],done:['ss.done','ok'],stop:['ss.stop','warn']}
  const cols=[['r.id','',t('r.id')+' / '+t('r.ba')],['r.st','',t('r.st')],['r.du','n',t('r.du')],['ss.m0','n',t('ss.m0')],['ss.w0','n',t('ss.w0')],['ss.wt','n',t('ss.wt')],['ss.we','n',t('ss.we')],['r.ex','ac',t('r.ex')]]
  return <div className="g"><Card cls="s12" label={t('r.t')}>
      <div className="sh"><Title icon="table" tone="var(--gold)">{t('r.t')}</Title><div className="ac2"><span className="chip sm">{t(rows.length===1?'r.n1':'r.n',{n:rows.length})}</span><Toggle className="b gold sm" title={t('ex.raw.t')} aria-label={t('ex.raw')} onClick={()=>downloadLiveRaw(S.liveRaw,S.H)}><CsvRawIcon/></Toggle><Toggle className="b sky sm" title={t('ex.wg.t')} aria-label={t('ex.wg')} onClick={()=>downloadWeigh(S.ss)}><CsvWeighIcon/></Toggle><Toggle className="b go sm" title={t('ex.all.t')} aria-label={t('ex.all')} onClick={()=>downloadAll(S.ss)}><CsvAllIcon/></Toggle></div></div>
      <div className="tw"><table className="st"><thead><tr>{cols.map(([k,cl,l])=><th key={k} className={cl}>{l}</th>)}</tr></thead><tbody>
        {rows.map((s,i)=><motion.tr key={s.id} className={s.st==='run'?'now':''} style={s.disabled?{opacity:0.52}:undefined} initial={{opacity:0,y:10}} animate={{opacity:s.disabled?0.52:1,y:0}} transition={{duration:.3,delay:Math.min(i,8)*.05,ease:'easeOut'}}>
          <td className="id"><span className="sid">{s.id}</span><span className="mut">{t('ss.b',{b:s.batch})}{s.disabled?' · '+t('ss.dis'):''}</span></td>
          <td data-label={t('r.st')}><span className={'chip sm '+stt[s.st][1]}><i className={'dot'+(s.st==='run'?' pulse':'')}/>{t(stt[s.st][0])}</span></td>
          <td className="n" data-label={t('r.du')}>{mnt(dur(s))}</td>
          <td className="n" data-label={t('ss.m0')}><span className="v">{f1(s.m0)}</span><span className="u">%</span></td>
          <td className="n" data-label={t('ss.w0')}><span className="v">{f0(s.w0)}</span><span className="u">g</span></td>
          <td className="n" data-label={t('ss.wt')}>{s.wt>0?<><span className="v">{f0(s.wt)}</span><span className="u">g</span></>:<span className="mut">—</span>}</td>
          <td className="n" data-label={t('ss.we')}><span style={{display:'inline-flex',alignItems:'center',gap:6}}>{s.we>0?<><span className="v">{f0(s.we)}</span><span className="u">g</span></>:<span className="mut">—</span>}{!S.ro&&(s.st==='done'||s.st==='stop')&&<button type="button" className="b sm" style={{minHeight:26,padding:'0 8px'}} title={t('ew.ed')} aria-label={t('ew.ed')+' '+s.id} onClick={()=>setEwS(s)}><Icon n="edit" className="ic"/></button>}</span></td>
          <td className="ac"><div className="ac2">{!S.ro&&<Toggle className={'b sm '+(s.disabled?'gold':'')} disabled={s.st==='run'} title={t(s.disabled?'ena.s':'dis.s')} aria-label={t(s.disabled?'ena.s':'dis.s')+' '+s.id} onClick={()=>act&&act('toggle_session',s.id)}><Icon n={s.disabled?'eyeOff':'eye'} className="csv"/></Toggle>}{!S.ro&&<Toggle className="b stop sm" disabled={s.st==='run'} title={t('del.s')} aria-label={t('del.s')+' '+s.id} onClick={()=>setDelS(s)}><Icon n="trash" className="csv del"/></Toggle>}<Toggle className="b go sm" title={t('ex')} aria-label={t('ex')+' '+s.id} onClick={()=>download(s)}><CsvIcon/><span className="bl">{t('ex')}</span></Toggle></div></td></motion.tr>)}</tbody></table></div></Card>
    <DelDialog s={delS} onClose={()=>setDelS(null)} onConfirm={id=>act&&act('del_session',id)}/>
    <EndWeightDialog session={ewS} onClose={()=>setEwS(null)} onSave={(id,w)=>act&&act('set_end_weight',{id,w})}/>
    <EventLog S={S} act={act} limit={30} cls="s6" scroll/>
    <Card cls="s6" label={t('r.db')}><Title icon="db" tone="var(--hum)">{t('r.db')}</Title><pre className="code">{JSON.stringify(db,null,2)}</pre><p className="mut">{t('r.dn')}</p></Card></div>
}
