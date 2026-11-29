import {motion} from 'motion/react'
import Icon from './Icon'
// Lencana ikon: melenting masuk sekali saat kartunya muncul. tone = warna lencana.
export function Badge({icon,tone}){
  return <motion.span className="ib" style={{'--tn':tone}} initial={{scale:.4,opacity:0}} whileInView={{scale:1,opacity:1}} viewport={{once:true}}
    transition={{type:'spring',stiffness:300,damping:18,delay:.2}}><Icon n={icon}/></motion.span>
}
// Judul kartu (h2) dengan lencana ikon di kiri.
export default function Title({icon,tone,children,style}){
  return <h2 className="hi" style={style}><Badge icon={icon} tone={tone}/><span>{children}</span></h2>
}
