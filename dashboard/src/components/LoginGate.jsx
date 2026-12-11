import {useState} from 'react'
import {motion} from 'motion/react'
import Card from './Card'
import LangToggle from './LangToggle'
import Title from './Title'
import Toggle from './Toggle'
import {signIn,signInGuest} from '../lib/firebase'
import {useT} from '../lib/i18n'
// Database terkunci (hanya akun yang login yang boleh baca/tulis), jadi dashboard meminta login dulu.
// Kata sandi hanya diketik di sini dan tidak disimpan; yang tersimpan hanya token sesi tab ini.
export default function LoginGate({onLogin,onSim}){
  const t=useT(),[e,setE]=useState(''),[p,setP]=useState(''),[busy,setBusy]=useState(false),[err,setErr]=useState(null)
  const go=async ev=>{ev.preventDefault();setBusy(true);setErr(null)
    try{await signIn(e.trim(),p);onLogin();return}
    catch(x){console.warn('Login gagal:',x.message);setErr({k:x instanceof TypeError?'lg.net':'lg.bad'})}   // kode asli Firebase hanya di konsol (F12), tidak ditampilkan
    setBusy(false)}
  const guest=async()=>{setBusy(true);setErr(null)
    try{await signInGuest();onLogin();return}
    catch(x){console.warn('Guest login gagal:',x.message);setErr({k:x instanceof TypeError?'lg.net':/ADMIN_ONLY_OPERATION/i.test(x.message)?'lg.anon':'lg.bad'})}
    setBusy(false)}
  return <div className="w">
    {/* Judul dan tombol bahasa sejajar satu baris (aturan .lgh di styles.css) */}
    <div className="lgh">
      <div className="fp" style={{flex:'none'}}><h1 className="bn"><motion.img src="/favicon.svg" alt="" width="30" height="30" initial={{scale:.4,rotate:-14,opacity:0}} animate={{scale:1,rotate:0,opacity:1}} transition={{type:'spring',stiffness:260,damping:13,delay:.15}} whileHover={{rotate:-8,scale:1.1}}/><motion.span initial={{opacity:0,x:-10}} animate={{opacity:1,x:0}} transition={{delay:.3,duration:.4,ease:'easeOut'}}>Smart Grain Dryer</motion.span></h1></div>
      <LangToggle/>
    </div>
    <div style={{maxWidth:440,margin:'0 auto'}}><Card label={t('lg.t')}><Title icon="power" tone="var(--grn)">{t('lg.t')}</Title><p className="mut" style={{marginBottom:12}}>{t('lg.d')}</p>
      <form onSubmit={go}>
        <label htmlFor="le">{t('lg.e')}</label><input id="le" className={'in'+(err?' er':'')} aria-invalid={Boolean(err)} type="email" autoComplete="username" value={e} onChange={x=>{setE(x.target.value);setErr(null)}} required/>
        <label htmlFor="lp">{t('lg.p')}</label><input id="lp" className={'in'+(err?' er':'')} aria-invalid={Boolean(err)} type="password" autoComplete="current-password" value={p} onChange={x=>{setP(x.target.value);setErr(null)}} required/>
        {err&&<p role="alert" className="er-t">{t(err.k)}</p>}
        <div className="sc" style={{marginTop:12}}><Toggle type="submit" className="b gold" disabled={busy}>{t('lg.go')}</Toggle><Toggle type="button" className="b sky" disabled={busy} onClick={guest}>{t('lg.gst')}</Toggle><Toggle type="button" className="b" disabled={busy} onClick={onSim}>{t('lg.sim')}</Toggle></div>
      </form><p className="mut" style={{marginTop:12}}>{t('lg.sn')}</p></Card></div></div>
}