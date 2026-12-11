import {useEffect,useRef,useState} from 'react'
import {AnimatePresence,motion} from 'motion/react'
import Card from '../components/Card'
import Icon from '../components/Icon'
import Title from '../components/Title'
import Toggle from '../components/Toggle'
import {f0,f1} from '../lib/format'
import {useLang,useT} from '../lib/i18n'
import useModal from '../lib/useModal'
import {MARGIN,bagOf,calUrl,calc,nextOf,notesOf} from '../lib/weigh'
// Log timbang manual. Tiap input langsung ditulis ke sessions/<id>/weighings dan notes, jadi semua penjaga melihat log yang sama.
const pad=n=>String(n).padStart(2,'0')
const nowS=()=>Math.floor(Date.now()/1000)
const hm=s=>{if(s==null)return'';const d=new Date(s*1000);return pad(d.getHours())+':'+pad(d.getMinutes())}
// "HH:MM" ke epoch detik, memilih hari yang paling dekat dengan ref (sesi bisa melewati tengah malam).
const toEp=(v,ref)=>{const m=/^(\d{1,2}):(\d{2})/.exec(v||'');if(!m)return null;const d=new Date(ref*1000);d.setHours(+m[1],+m[2],0,0);let e=Math.floor(d.getTime()/1000);if(e-ref>43200)e-=86400;else if(ref-e>43200)e+=86400;return e}
const num=v=>{const n=parseFloat(String(v).replace(',','.'));return Number.isFinite(n)?n:null}

function useNow(){const [n,setN]=useState(nowS);useEffect(()=>{const id=setInterval(()=>setN(nowS()),30000);return()=>clearInterval(id)},[]);return n}
function Dur({h}){const t=useT();if(h==null||!Number.isFinite(h))return'—';const m=Math.round(h*60);return m<60?m+' '+t('u.m'):Math.floor(m/60)+t('u.h')+' '+m%60+t('u.m')}

function Next({c,now}){
  const t=useT(),{lang}=useLang(),nx=nextOf(c),{rows,ws}=calc(c),cur=[...rows].reverse().find(r=>r.w!=null)
  const day=s=>{const d=new Date(s*1000),td=new Date();return d.toDateString()===td.toDateString()?'':d.toLocaleDateString(lang==='en'?'en-US':'id-ID',{weekday:'short',day:'numeric'})+' '}
  const clock=s=>day(s)+hm(s)
  const cls=nx.k==='done'?'ok':['w','go','flat','low','bad'].includes(nx.k)?'warn':''
  const big=nx.at?clock(nx.at):t('wb.'+nx.k)
  const msg=t('wm.'+nx.k,{e:nx.end?clock(nx.end):'',w:nx.w!=null?f0(nx.w):'',ws:f0(ws),m:nx.m!=null?f1(nx.m):''})
  const left=nx.at?Math.round((nx.at-now)/60):null
  return <Card cls="s4" label={t('wg.nt')}>
    <Title icon="clock" tone="var(--gold)">{t(nx.k==='first'?'wg.f':nx.k==='done'?'wg.dt':'wg.nt')}</Title>
    <p className={'big wg-big '+cls}>{big}</p>
    {left!=null&&c.st==='run'&&<p className={'wg-cd'+(left<=0?' late':'')}>{left>0?t('wg.in',{d:left<60?left+' '+t('u.m'):Math.floor(left/60)+t('u.h')+' '+left%60+t('u.m')}):left===0?t('wg.now'):t('wg.late',{d:-left+' '+t('u.m')})}</p>}
    <p className="mut wg-msg">{msg}</p>
    {nx.at&&c.st==='run'&&<motion.a whileTap={{scale:.95}} className="b gold sm wg-cal" href={calUrl({title:t('wg.ct',{id:c.id,b:c.batch}),at:nx.at,details:msg+' '+location.origin})} target="_blank" rel="noopener noreferrer">{t('wg.cal')}</motion.a>}
    <dl className="wg-kv">
      <div><dt>{t('mo')}</dt><dd>{cur?.m!=null?f1(cur.m):f1(c.m0)}%</dd></div>
      <div><dt>{t('wg.ws')}</dt><dd>{f0(ws)} g</dd><small className="mut">{t('wg.wt',{w:f0(c.wt),n:MARGIN})}</small></div>
      <div><dt>{t('wg.rate')}</dt><dd>{cur?.laju!=null?f1(cur.laju)+' g/'+t('u.hr'):'—'}</dd></div>
      <div><dt>{t('wg.eff')}</dt><dd><Dur h={cur?cur.eff:0}/></dd></div>
    </dl>
    <p className="mut">{t('wg.rule',{n:MARGIN})}</p>
  </Card>
}

function DelWeighDialog({item,onClose,onConfirm}){
  const t=useT(),ref=useRef()
  useModal(ref,Boolean(item))
  return <dialog ref={ref} className="dlg" onCancel={e=>{e.preventDefault();onClose()}} onClose={onClose} onClick={e=>e.target===ref.current&&onClose()} aria-labelledby="wdt">
    <div className="dh"><span className="ib" style={{'--tn':'#ff8a7d'}}><Icon n="trash"/></span><h2 id="wdt">{item?t('wg.del?',{n:item.n}):''}</h2></div>
    <p>{item?t('wg.delm',{n:item.n}):''}</p>
    <div className="sc" style={{marginTop:16}}>
      <button type="button" className="b" onClick={onClose}>{t('ss.no')}</button>
      <button type="button" className="b stop" onClick={()=>{if(item)onConfirm(item.k);onClose()}}><Icon n="trash" className="ic"/>{t('del.y')}</button>
    </div>
  </dialog>
}

function Row({r,i,act,live,onDel}){
  const t=useT(),set=v=>act('weigh',{op:'set',k:r.k,v}),open=r.w==null||r.go==null
  return <motion.li layout="position" className={'wg-row'+(open?' open':'')} initial={{opacity:0,y:-8}} animate={{opacity:1,y:0}} exit={{opacity:0,scale:.97}} transition={{duration:.22}}>
    <div className="wg-hd"><b>{t('wg.n',{n:i+1})}</b>{r.by&&<span className="mut">{t('wg.by',{b:r.by})}</span>}
      {live&&<Toggle className="b stop sm" onClick={()=>onDel({k:r.k,n:i+1})}><Icon n="trash" className="ic"/>{t('wg.del')}</Toggle>}</div>
    <div className="wg-in">
      <label>{t('wg.st')}<input className="in" type="time" key={'s'+r.st} defaultValue={hm(r.st)} disabled={!live} onBlur={e=>{const v=toEp(e.target.value,r.st);if(v!=null&&v!==r.st)set({stop_time:v})}}/></label>
      <label className="wg-w">{t('wg.w')}<input className="in" inputMode="decimal" key={'w'+r.w} defaultValue={r.w??''} disabled={!live} placeholder="g" onBlur={e=>{const v=num(e.target.value);if(v!==r.w)set({weight_g:v})}} onKeyDown={e=>e.key==='Enter'&&e.currentTarget.blur()}/></label>
      <label>{t('wg.go')}<span className="wg-tw"><input className="in" type="time" key={'g'+r.go} defaultValue={hm(r.go)} disabled={!live} onBlur={e=>{const v=e.target.value?toEp(e.target.value,r.go??r.st):null;if(v!==r.go)set({resume_time:v})}}/>
        {live&&<Toggle className="b sky sm" onClick={()=>set({resume_time:nowS()})}>{t('wg.kini')}</Toggle>}</span></label>
    </div>
    {r.w!=null&&<p className="wg-res"><span>{t('mo')} <b>{f1(r.m)}%</b></span><span>{t('wg.rate')} <b>{r.laju!=null?f1(r.laju)+' g/'+t('u.hr'):'—'}</b></span><span>{t('wg.left')} <b>{r.sisa===0?t('wg.fin'):<Dur h={r.sisa}/>}</b></span>{r.go!=null&&<span>{t('wg.pause')} <b><Dur h={(r.go-r.st)/3600}/></b></span>}</p>}
  </motion.li>
}

export function Bag(){
  const t=useT(),[w,setW]=useState('1000'),[m,setM]=useState(24),b=bagOf(num(w)||0,m)
  return <Card cls="s6" label={t('bg.t')} delay={.08}><Title icon="drop" tone="var(--hum)">{t('bg.t')}</Title><div className="wg-pane">
    <p className="mut">{t('bg.d')}</p>
    <label htmlFor="bgw">{t('bg.w')}</label><input id="bgw" className="in" inputMode="decimal" value={w} onChange={e=>setW(e.target.value)}/>
    <div className="seg" role="group" aria-label={t('bg.m')} style={{marginTop:10}}>{[20,24,28].map(v=><Toggle key={v} on={m===v} onClick={()=>setM(v)}>{v}%</Toggle>)}</div>
    <dl className="wg-kv"><div><dt>{t('bg.dry')}</dt><dd>{f0(b.dry)} g</dd></div><div><dt>{t('bg.water')}</dt><dd>{f0(b.water)} ml</dd></div></dl>
    <ol className="wg-steps">{[1,2,3,4,5].map(i=><li key={i}>{t('bg.s'+i)}</li>)}</ol>
  </div></Card>
}

export function Formula(){
  const t=useT()
  return <Card cls="s6" label={t('fm.t')} delay={.12}><Title icon="flask" tone="var(--s3)">{t('fm.t')}</Title><div className="wg-pane">
    <p className="mut">{t('fm.a')}</p>
    <pre className="code">{t('fm.ac')}</pre>
    <p className="mut">{t('fm.b')}</p>
    <pre className="code">{t('fm.bc')}</pre>
    <p className="mut">{t('fm.c')}</p>
    <pre className="code">{t('fm.cc')}</pre>
    <p className="mut">{t('fm.d')}</p>
    <p className="mut">{t('fm.e')}</p>
  </div></Card>
}

export default function Weighing({S,act}){
  const t=useT(),now=useNow(),c=S.cur,[by,setBy]=useState(()=>{try{return localStorage.getItem('wg-by')||''}catch{return''}}),[note,setNote]=useState(''),[delItem,setDelItem]=useState(null)
  // Hanya sesi yang berjalan ditampilkan; sesi yang sudah selesai atau dihentikan dibaca di Riwayat.
  if(!c||c.st!=='run')return <Card cls="s12" label={t('wg.t')} delay={.04}><Title icon="weight" tone="var(--gold)">{t('wg.t')}</Title>
    <p className="mut">{c&&c.st!=='none'&&c.st!=='live'?t('wg.ed',{id:c.id}):t('wg.e')}</p></Card>
  const live=!S.ro,{rows}=calc(c),notes=notesOf(c),open=rows.findIndex(r=>r.w==null||r.go==null)
  const who=()=>by.trim()||'-'
  const keyOf=ts=>ts+'_'+Math.random().toString(36).slice(2,5)
  const add=()=>{const ts=nowS();act('weigh',{op:'add',k:String(ts),ts,by:who()})}
  const addNote=()=>{const x=note.trim();if(!x)return;const ts=nowS();act('weigh',{op:'note',k:keyOf(ts),ts,text:x,by:who()});setNote('')}
  return <><Next c={c} now={now}/>
    <Card cls="s8" label={t('wg.t')} delay={.04}>
      <div className="sh"><Title icon="weight" tone="var(--gold)">{t('wg.t')}</Title>
        <input className="in wg-by" placeholder={t('wg.who')} aria-label={t('wg.who')} value={by} onChange={e=>{setBy(e.target.value);try{localStorage.setItem('wg-by',e.target.value)}catch{}}}/></div>
      <p className="mut">{t('wg.d')}</p>
      {rows.length?<ol className="wg-list"><AnimatePresence initial={false}>{rows.map((r,i)=><Row key={r.k} r={r} i={i} act={act} live={live} onDel={setDelItem}/>)}</AnimatePresence></ol>:<p className="mut" style={{marginTop:12}}>{t('wg.none')}</p>}
      {open>=0?<p className="mut wg-hint">{t('wg.open',{n:open+1})}</p>:<div className="sc" style={{marginTop:14}}><Toggle className="b go" onClick={add}>{t('wg.add')}</Toggle></div>}
      <label htmlFor="wgn" className="wg-lb">{t('wg.note')}</label>
      <div className="wg-tw"><input id="wgn" className="in" value={note} placeholder={t('wg.np')} onChange={e=>setNote(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addNote()}/><Toggle className="b go sm" onClick={addNote}>{t('wg.na')}</Toggle></div>
      {notes.length>0&&<ul className="wg-notes"><AnimatePresence initial={false}>{notes.map(n=><motion.li key={n.k} layout="position" initial={{opacity:0,y:-6}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:.2}}><span className="mut">{hm(n.ts)} · {n.by}</span> {n.text}</motion.li>)}</AnimatePresence></ul>}
    </Card>
    <DelWeighDialog item={delItem} onClose={()=>setDelItem(null)} onConfirm={k=>act('weigh',{op:'del',k})}/></>
}
