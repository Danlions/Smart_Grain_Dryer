import {useCallback,useEffect,useReducer,useRef} from 'react'
import {act as act0,create,step} from '../lib/sim'
// Simulasi hidup di satu objek (ref); useReducer hanya "membangunkan" React tiap detik.
// ESP32 mengirim data tiap 3 detik, jadi tiap 3 detik simulasi maju 3 menit.
export default function useDryerSim(){
  const ref=useRef(null);if(!ref.current)ref.current=create()
  const c=useRef(0),[,bump]=useReducer(x=>x+1,0)
  useEffect(()=>{const id=setInterval(()=>{const S=ref.current
    if(!S.off&&c.current%3===0){S.age=0;step(S);step(S);step(S)}else S.age++
    c.current++;bump()},1000);return()=>clearInterval(id)},[])
  const act=useCallback((t,a)=>{act0(ref.current,t,a);if(t==='reset')c.current=0;bump()},[])
  return{S:ref.current,act}
}
