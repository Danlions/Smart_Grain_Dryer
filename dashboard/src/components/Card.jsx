import {motion,useReducedMotion} from 'motion/react'
// Muncul sekali saat kartu masuk layar (scroll reveal): fade + geser 24px dari bawah.
// Tujuannya memberi petunjuk arah baca; sekali saja agar tidak mengganggu saat data berubah.
export default function Card({cls='',delay=0,children,label}){
  const reduce=useReducedMotion()
  return <motion.div className={'rv '+cls} initial={{opacity:0,y:reduce?0:24}} whileInView={{opacity:1,y:0}}
    viewport={{once:true,margin:'0px 0px -40px 0px'}} transition={{duration:.5,delay,ease:'easeOut'}}>
    {/* hover: kartu terangkat 2px, tanda halus bahwa area ini bisa disentuh/dibaca */}
    <motion.section className="c" aria-label={label} whileHover={{y:-2}} transition={{type:'spring',stiffness:400,damping:30}}>{children}</motion.section></motion.div>
}
