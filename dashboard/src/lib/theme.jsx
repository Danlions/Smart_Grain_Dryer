import {createContext,useContext,useEffect,useRef,useState} from 'react'

const timeTheme=()=>{const h=new Date().getHours();return h>=6&&h<18?'day':'night'}
const C=createContext(null)
export const useTheme=()=>useContext(C)

export function ThemeProvider({children}){
  const [theme,setT]=useState(timeTheme),manual=useRef(false)
  const setTheme=v=>{manual.current=true;setT(v)}
  useEffect(()=>{
    document.documentElement.dataset.theme=theme
  },[theme])
  useEffect(()=>{
    const id=setInterval(()=>{if(!manual.current)setT(timeTheme())},60000)
    return()=>clearInterval(id)
  },[])
  return <C.Provider value={{theme,setTheme}}>{children}</C.Provider>
}
