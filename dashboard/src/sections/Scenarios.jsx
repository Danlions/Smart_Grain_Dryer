import {useState} from 'react'
import {motion,AnimatePresence} from 'motion/react'
import Toggle from '../components/Toggle'
import {Badge} from '../components/Title'
import {useT} from '../lib/i18n'
export default function Scenarios({S,act}){
  const t=useT(),[open,setOpen]=useState(false)
  return <><motion.div className="scen-panel" initial={{opacity:0,y:-10}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-10}} transition={{duration:.2}}>
    <motion.summary className="scen-summary" onClick={()=>setOpen(!open)}
      whileHover={{x:2}} whileTap={{scale:.97}} style={{cursor:'pointer'}}>
      <motion.span whileHover={{scale:1.12,rotate:-6}} whileTap={{scale:.9,rotate:6}}
        transition={{type:'spring',stiffness:400,damping:18}} style={{display:'inline-flex'}}>
        <Badge icon="flask" tone="var(--amb)"/>
      </motion.span>
      <motion.span whileHover={{color:'var(--amb)'}} transition={{duration:.15}}>{t('x.s')}</motion.span>
    </motion.summary>
    <AnimatePresence initial={false}>
    {open&&<motion.div key="scen-body"
      initial={{height:0,opacity:0}}
      animate={{height:'auto',opacity:1}}
      exit={{height:0,opacity:0}}
      transition={{height:{duration:.28,ease:[.4,0,.2,1]},opacity:{duration:.18}}}
      style={{overflow:'hidden'}}>
      <div className="sc" style={{paddingTop:4}}>
        <motion.div className="scen-tog" style={S.off?{borderColor:'var(--amb)'}:undefined}>
          <Toggle className="b sm gold" on={S.off} onClick={()=>act('conn')}>{t('x.c')}</Toggle>
        </motion.div>
        <motion.div className="scen-tog" style={S.bad1?{borderColor:'var(--amb)'}:undefined}>
          <Toggle className="b sm gold" on={S.bad1} onClick={()=>act('sensor1')}>{t('x.b1')}</Toggle>
        </motion.div>
        <motion.div className="scen-tog" style={S.bad2?{borderColor:'var(--amb)'}:undefined}>
          <Toggle className="b sm gold" on={S.bad2} onClick={()=>act('sensor2')}>{t('x.b2')}</Toggle>
        </motion.div>
        <motion.div className="scen-tog" style={S.bad?{borderColor:'var(--amb)'}:undefined}>
          <Toggle className="b sm gold" on={S.bad} onClick={()=>act('sensor')}>{t('x.b')}</Toggle>
        </motion.div>
        <motion.div className="scen-tog">
          <Toggle className="b sm gold" onClick={()=>act('over')}>{t('x.o')}</Toggle>
        </motion.div>
        <motion.div className="scen-tog">
          <Toggle className="b sm gold" onClick={()=>act('reset')}>{t('x.r')}</Toggle>
        </motion.div>
      </div>
    </motion.div>}
    </AnimatePresence>
  </motion.div><p className="mut">{t('x.n')}</p></>
}
