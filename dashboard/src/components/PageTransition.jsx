import {motion} from 'motion/react'
// Halaman baru masuk dari kanan, halaman lama keluar ke kiri: arah geser menandakan "maju".
export default function PageTransition({children}){
  return <motion.div initial={{opacity:0,x:24}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-24}} transition={{duration:.25,ease:'easeOut'}}>{children}</motion.div>
}
