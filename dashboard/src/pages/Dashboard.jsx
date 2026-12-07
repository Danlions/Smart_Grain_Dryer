import SessionBar from '../sections/SessionBar'
import Hero from '../sections/Hero'
import Weighing from '../sections/Weighing'
import Controls from '../sections/Controls'
import Charts from '../sections/Charts'
import Sensors from '../sections/Sensors'
import EventLog from '../sections/EventLog'
import Scenarios from '../sections/Scenarios'
export default function Dashboard({S,act}){
  return <><div className="g"><SessionBar S={S} act={act}/><Weighing S={S} act={act}/><Hero S={S}/><Controls S={S} act={act}/><Charts S={S}/><Sensors S={S}/><EventLog S={S} limit={30} scroll/></div>{!S.live&&<Scenarios S={S} act={act}/>}</>
}
