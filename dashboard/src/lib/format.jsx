import {useT} from './i18n'
let loc='id-ID'
export const setLoc=l=>{loc=l}
export const f1=v=>v.toLocaleString(loc,{minimumFractionDigits:1,maximumFractionDigits:1})
export const f0=v=>Math.round(v).toLocaleString(loc)
export function Duration({m}){const t=useT(),h=Math.floor(m/60),n=Math.round(m%60)
  return <>{h?<>{h}<small>{t('u.h')}</small></>:null}{n}<small>{t('u.m')}</small></>}
