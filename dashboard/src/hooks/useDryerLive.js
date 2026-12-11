import {useEffect,useReducer,useRef} from 'react'
import {createLive} from '../lib/liveStore'
// Pengganti useDryerSim: data asli dari Firebase. Bentuk objek S sama, jadi tampilan tidak perlu diubah banyak.
export default function useDryerLive(onAuth,readOnly=false){
  const [,bump]=useReducer(x=>x+1,0),ref=useRef(null)
  if(!ref.current)ref.current=createLive({onAuth,onChange:bump,readOnly})
  useEffect(()=>{const L=ref.current;L.start();return()=>L.stop()},[])
  return{S:ref.current.get(),act:ref.current.act}
}
