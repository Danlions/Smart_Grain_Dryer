import {Suspense,lazy,useEffect,useState} from 'react'
import {AnimatePresence,MotionConfig,motion,useReducedMotion} from 'motion/react'
import AlertBar from './components/AlertBar'
import Background from './components/Background'
import Header from './components/Header'
import StatusRow from './components/StatusRow'
import PageLoader from './components/PageLoader'
import PageTransition from './components/PageTransition'
import ScrollProgress from './components/ScrollProgress'
import ScrollTop from './components/ScrollTop'
import LoginGate from './components/LoginGate'
import useDryerLive from './hooks/useDryerLive'
import useDryerSim from './hooks/useDryerSim'
import useHashRoute from './hooks/useHashRoute'
import {configured,hasSession,isGuest,signOut} from './lib/firebase'
import {LangProvider} from './lib/i18n'
import {ThemeProvider} from './lib/theme'
import Dashboard from './pages/Dashboard'
import History from './pages/History'
import Weigh from './pages/Weigh'
const Machine3D=lazy(()=>import('./pages/Machine3D'))
function Shell({S,act}){
  const route=useHashRoute(),reduce=useReducedMotion()
  // route = halaman yang diminta; shown = halaman yang tampil. Selisihnya adalah jeda pemuatan:
  // halaman lama keluar, latar dan pemuat terlihat, baru halaman baru masuk.
  // shown dimulai null: saat web pertama dibuka pun pemuat tampil dulu, sama seperti saat pindah halaman.
  const [shown,setShown]=useState(route),ms=reduce?250:800,loading=shown!==route
  useEffect(()=>{if(!loading)return;const id=setTimeout(()=>setShown(route),ms);return()=>clearTimeout(id)},[route,loading,ms])
  return <><ScrollProgress/><div className="w">
    <Header route={route} hidden={shown===null}/>
    {/* Chip status + peringatan hilang selama pemuat (awal buka dan setiap pindah halaman), lalu memudar masuk bersama halaman.
        Hanya opacity, jadi tinggi tata letak tetap dan tidak ada lompatan. */}
    <motion.div initial={{opacity:0}} animate={{opacity:loading?0:1}} transition={{duration:loading?.2:.5,ease:'easeOut'}} style={{pointerEvents:loading?'none':'auto'}}><StatusRow S={S}/><AlertBar S={S}/></motion.div>
    <div style={{minHeight:'70vh'}}><AnimatePresence mode="wait" initial={false} onExitComplete={()=>scrollTo({top:0,behavior:'instant'})}>{!loading&&<PageTransition key={shown}>
      {shown==='riwayat'?<History S={S} act={act}/>:shown==='training'?<Weigh S={S} act={act}/>:shown==='mesin'?<Suspense fallback={null}><Machine3D S={S} act={act}/></Suspense>:<Dashboard S={S} act={act}/>}</PageTransition>}</AnimatePresence></div>
    <AnimatePresence>{loading&&<PageLoader key="ld" page={route} ms={ms}/>}</AnimatePresence>
  </div></>
}
// reducedMotion="user": jika perangkat memakai "kurangi gerakan", Motion mematikan animasi geser/skala dan menyisakan fade.
function SimApp({onBack}){const {S,act}=useDryerSim();return <Shell S={onBack?{...S,back:onBack}:S} act={act}/>}
function LiveApp({onLogout}){const {S,act}=useDryerLive(onLogout,isGuest());return <Shell S={S} act={act}/>}
// Root memilih halaman (login / data langsung / simulasi). Setiap perpindahan, termasuk buka web pertama kali,
// memutar pemuat dulu (shown = yang tampil, view = tujuan).
function Root(){
  const [view,setView]=useState(!configured?'sim':hasSession()?'live':'login'),[shown,setShown]=useState(null)
  const [lbl,setLbl]=useState(!configured?'ld.sim':hasSession()?'ld.live':'ld.lg'),reduce=useReducedMotion(),ms=reduce?250:800
  const go=(v,l)=>{setLbl(l);setView(v)},loading=shown!==view
  useEffect(()=>{if(!loading)return;const id=setTimeout(()=>setShown(view),ms);return()=>clearTimeout(id)},[view,loading,ms])
  const page=shown==='sim'?<SimApp onBack={configured?()=>go('login','ld.out'):null}/>:shown==='live'?<LiveApp onLogout={()=>{signOut();go('login','ld.out')}}/>:<LoginGate onLogin={()=>go('live','ld.in')} onSim={()=>go('sim','ld.sim')}/>
  // Sama seperti Dasbor <-> Riwayat: halaman lama keluar ke kiri, pemuat tampil, halaman baru masuk dari kanan. Latar tetap ada sepanjang waktu.
  return <><Background/>
    <AnimatePresence mode="wait" initial={false} onExitComplete={()=>scrollTo({top:0,behavior:'instant'})}>{!loading&&<PageTransition key={shown}>{page}</PageTransition>}</AnimatePresence>
    <AnimatePresence>{loading&&<PageLoader key="ld" label={lbl} ms={ms}/>}</AnimatePresence>
    <ScrollTop/></>
}
export default function App(){return <ThemeProvider><LangProvider><MotionConfig reducedMotion="user"><Root/></MotionConfig></LangProvider></ThemeProvider>}
