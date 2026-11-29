import {useEffect,useState} from 'react'
// Router mini: halaman ditentukan oleh bagian setelah '#' di URL. Cukup untuk dua halaman.
const get=()=>location.hash==='#/riwayat'?'riwayat':'dasbor'
export default function useHashRoute(){
  const [r,set]=useState(get)
  useEffect(()=>{const f=()=>set(get());addEventListener('hashchange',f);return()=>removeEventListener('hashchange',f)},[])
  return r
}
