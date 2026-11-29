import {useEffect} from 'react'
// Buka/tutup <dialog> dengan animasi keluar: kelas .out memutar animasi singkat, baru dialog benar-benar ditutup.
// Tanpa ini d.close() menutup seketika sehingga terlihat patah (hanya animasi masuk yang ada).
export default function useModal(ref,open,onOpen){
  useEffect(()=>{
    const d=ref.current;if(!d)return
    let tm
    if(open){d.classList.remove('out');if(!d.open){onOpen&&onOpen();d.showModal()}}
    else if(d.open){
      if(matchMedia('(prefers-reduced-motion:reduce)').matches)d.close()
      else{d.classList.add('out');tm=setTimeout(()=>{d.close();d.classList.remove('out')},180)}
    }
    return()=>clearTimeout(tm)
  },[open])   // eslint-disable-line react-hooks/exhaustive-deps
}
