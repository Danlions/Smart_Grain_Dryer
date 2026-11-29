import {motion} from 'motion/react'
// whileHover: tombol membesar sedikit saat disorot mouse. whileTap: mengecil sedikit saat ditekan. Keduanya umpan balik instan.
export default function Toggle({on,onClick,disabled,children,...p}){
  return <motion.button className="b" aria-pressed={on} disabled={disabled} onClick={onClick} whileHover={disabled?undefined:{scale:1.04}} whileTap={disabled?undefined:{scale:.95}} {...p}>{children}</motion.button>
}
