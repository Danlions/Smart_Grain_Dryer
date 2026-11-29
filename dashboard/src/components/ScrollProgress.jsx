import {motion,useScroll,useSpring} from 'motion/react'
// Garis hijau di atas layar memanjang sesuai posisi scroll. useSpring menghaluskan lonjakan.
export default function ScrollProgress(){
  const {scrollYProgress}=useScroll(),scaleX=useSpring(scrollYProgress,{stiffness:120,damping:30})
  return <motion.div className="sp" style={{scaleX}} aria-hidden="true"/>
}
