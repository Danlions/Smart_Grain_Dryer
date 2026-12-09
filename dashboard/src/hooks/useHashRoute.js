import {useEffect,useState} from 'react'
// Router mini: halaman ditentukan oleh bagian setelah '#' di URL.
const get=()=>({'#/prototype':'mesin','#/mesin':'mesin','#/riwayat':'riwayat','#/training':'training','#/timbang':'training'})[location.hash]||'dasbor'
export default function useHashRoute(){
  const [r,set]=useState(get)
  useEffect(()=>{const f=()=>set(get());addEventListener('hashchange',f);return()=>removeEventListener('hashchange',f)},[])
  return r
}
