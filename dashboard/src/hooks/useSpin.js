import {useAnimationFrame,useMotionValue,useReducedMotion} from 'motion/react'
// Putaran kontinu yang bisa berhenti di sudut terakhir (tidak melompat ke 0 saat dimatikan).
// dps = derajat per detik. Jika "kurangi gerakan" aktif, tidak berputar sama sekali.
export default function useSpin(on,dps){
  const angle=useMotionValue(0),reduce=useReducedMotion()
  useAnimationFrame((_,dt)=>{if(on&&!reduce)angle.set((angle.get()+dps*dt/1000)%360)})
  return angle
}
