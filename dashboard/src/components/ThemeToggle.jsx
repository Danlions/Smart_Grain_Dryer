import {motion} from 'motion/react'
import {useT} from '../lib/i18n'
import {useTheme} from '../lib/theme'

const ICON={
  day:<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="12" fill="#2f86cf"/><circle cx="12" cy="12" r="4.5" fill="#ffe066"/><g stroke="#ffe066" strokeWidth="1.8" strokeLinecap="round"><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M18 6l-1.4 1.4M7.4 16.6 6 18"/></g></svg>,
  night:<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="12" fill="#10213d"/><path d="M14.8 5.8a6.4 6.4 0 1 0 3.4 11.4 5.2 5.2 0 0 1-3.4-11.4z" fill="#ffe08a"/><circle cx="17" cy="7.5" r="1" fill="#fff"/><circle cx="18.2" cy="11.2" r=".75" fill="#fff"/></svg>
}

export default function ThemeToggle(){
  const t=useT(),{theme,setTheme}=useTheme()
  return <div className="nav" role="group" aria-label={t('th')}>{['day','night'].map((k,i)=>
    <motion.button key={k} className="lb fl" aria-pressed={theme===k} aria-label={t('th.'+k)} title={t('th.'+k)} onClick={()=>setTheme(k)} whileTap={{scale:.95}}>
      {theme===k&&<motion.span className="ul" layoutId="theme-ul" transition={{type:'spring',stiffness:380,damping:30}}/>}<motion.span style={{display:'flex'}} initial={{scale:0,rotate:-90}} animate={{scale:theme===k?1.08:1,rotate:0}} transition={{type:'spring',stiffness:300,damping:16,delay:.35+i*.1}} whileHover={{scale:1.18,rotate:8}}>{ICON[k]}</motion.span></motion.button>)}</div>
}
