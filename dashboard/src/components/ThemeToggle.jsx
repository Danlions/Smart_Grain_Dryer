import {AnimatePresence,motion} from 'motion/react'
import {useT} from '../lib/i18n'
import {useTheme} from '../lib/theme'
import {playTap} from '../lib/sound'

const SUN=<svg viewBox="0 0 24 24" fill="none" stroke="#ffd84d" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="#ffd84d"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/></svg>
const MOON=<svg viewBox="0 0 24 24" fill="#ffffff" aria-hidden="true"><path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a.6.6 0 0 0-.7-.7 8.5 8.5 0 1 0 11.4 11.4.6.6 0 0 0-.7-.7z"/></svg>

export default function ThemeToggle(){
  const t=useT(),{theme,setTheme}=useTheme(),night=theme==='night'
  return <motion.button type="button" className="th-btn" aria-pressed={night} aria-label={t(night?'th.day':'th.night')} title={t(night?'th.day':'th.night')}
    onClick={()=>{playTap();setTheme(night?'day':'night')}} whileHover={{scale:1.08}} whileTap={{scale:.92}}>
    <AnimatePresence mode="wait" initial={false}>
      <motion.span key={theme} style={{display:'flex'}}
        initial={{rotate:-80,scale:.5,opacity:0}} animate={{rotate:0,scale:1,opacity:1}} exit={{rotate:80,scale:.5,opacity:0}}
        transition={{duration:.32,ease:[.22,1,.36,1]}}>{night?MOON:SUN}</motion.span>
    </AnimatePresence>
  </motion.button>
}
