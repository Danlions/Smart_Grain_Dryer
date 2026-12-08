import SessionBar from '../sections/SessionBar'
import Weighing,{Bag,Formula} from '../sections/Weighing'
export default function Weigh({S,act}){
  return <div className="g wg-page"><SessionBar S={S} act={act}/><Weighing S={S} act={act}/><Bag/><Formula/></div>
}
