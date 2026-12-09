import {motion} from 'motion/react'
import {useT} from '../lib/i18n'
// Pemuat bertema gabah: lima butir melompat bergelombang seperti gabah teraduk di drum, dan garis emas mengisi
// selama jeda. Jeda ini sengaja ada agar latar sawah terlihat sejenak. Kedipan opacity tetap jalan saat "kurangi gerakan".
export default function PageLoader({page,ms,label}){
  const t=useT()
  return <div className="ldw"><motion.div className="c ld" role="status" initial={{opacity:0,scale:.92}} animate={{opacity:1,scale:1}} exit={{opacity:0,scale:.96}} transition={{duration:.25,delay:.12}}>
    <div className="gr">{[0,1,2,3,4].map(i=><motion.i key={i} animate={{y:[0,-16,0],opacity:[.55,1,.55]}} transition={{duration:.7,repeat:Infinity,delay:i*.1,ease:'easeInOut'}}/>)}</div>
    <p>{label?t(label):t('ld',{p:t({mesin:'nav.m',riwayat:'nav.h',training:'nav.w',timbang:'nav.w'}[page]||'nav.d')})}</p>
    <div className="lb2"><motion.i initial={{width:0}} animate={{width:'100%'}} transition={{duration:ms/1000,ease:'linear'}}/></div>
  </motion.div></div>
}
