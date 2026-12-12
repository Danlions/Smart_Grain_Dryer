import {motion} from 'motion/react'
import {playSuccess,playTap,playWarn} from '../lib/sound'
// whileHover: tombol membesar sedikit saat disorot mouse. whileTap: mengecil sedikit saat ditekan. Keduanya umpan balik instan.
export default function Toggle({on,onClick,disabled,sound='tap',children,...p}){
  const click=e=>{
    if(!disabled){
      if(sound==='ok')playSuccess()
      else if(sound==='warn')playWarn()
      else if(sound)playTap()
    }
    onClick&&onClick(e)
  }
  return <motion.button className="b" aria-pressed={on} disabled={disabled} onClick={click} whileHover={disabled?undefined:{scale:1.04}} whileTap={disabled?undefined:{scale:.95}} {...p}>{children}</motion.button>
}
