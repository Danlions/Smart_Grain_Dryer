// Ikon garis 24x24 buatan sendiri (tanpa pustaka tambahan). Warna mengikuti currentColor.
const P={
  clock:<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  drop:<path d="M12 3s6 6.2 6 10.5a6 6 0 0 1-12 0C6 9.2 12 3 12 3z"/>,
  sliders:<><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></>,
  power:<><path d="M12 3v8"/><path d="M6.4 6.6a8 8 0 1 0 11.2 0"/></>,
  spark:<><path d="M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8L11 3z"/><path d="M19 16v4M17 18h4"/></>,
  thermo:<><path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z"/><path d="M12 11v5"/></>,
  cloud:<><path d="M7 15a4 4 0 0 1-.4-7.98A5.5 5.5 0 0 1 17.2 7.5 3.8 3.8 0 0 1 17 15z"/><path d="M8 18v2M12 18v3M16 18v2"/></>,
  weight:<><path d="M7 9h10l2 11H5L7 9z"/><circle cx="12" cy="6" r="2.5"/></>,
  chip:<><rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/></>,
  log:<><path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></>,
  flask:<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3M7.5 14h9"/>,
  layers:<path d="M12 3 3 8l9 5 9-5-9-5zM3 13l9 5 9-5"/>,
  table:<><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 10h18M9 10v10"/></>,
  db:<path d="M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>,
  flame:<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.3 2-4.4.3 1.4 1 2 1.8 2.4C10.5 8.4 11 5.8 12 3z"/>,
  fan:<><circle cx="12" cy="12" r="1.3"/>{[0,120,240].map(a=><path key={a} transform={`rotate(${a} 12 12)`} d="M12 10.7c-1.2-3.6-.8-7.4 2-8.2 2.4-.7 3 3.4-2 8.2z"/>)}</>,
  drum:<><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/><path d="M12 4v5.5M18.9 16l-4.7-2.8M5.1 16l4.7-2.8"/></>,
  trash:<><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v5M14 11v5"/></>,
  cube:<><path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3z"/><path d="M12 12 4 7.5M12 12l8-4.5M12 12v9"/></>,
  info:<><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></>,
  valve:<><path d="M4 12h4l4-5 4 5h4"/><path d="M12 7v10M8 17h8"/></>,
  eye:<><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="3"/></>,
  eyeOff:<><path d="M3 3l18 18M10.6 10.6a3 3 0 0 0 4.2 4.2M9.9 4.2A10.7 10.7 0 0 1 12 4c6.4 0 10 8 10 8a18.5 18.5 0 0 1-3.2 4.3M6.6 6.6A18.3 18.3 0 0 0 2 12s3.6 8 10 8a10.4 10.4 0 0 0 5.4-1.5"/></>,
  bell:<><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></>,
  bellOff:<><path d="M13.73 21a2 2 0 0 1-3.46 0"/><path d="M18.63 13A17.89 17.89 0 0 1 18 8a6 6 0 0 0-9.33-5"/><path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14"/><path d="M2 2l20 20"/></>,
  edit:<><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></>
}
export default function Icon({n,...p}){
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>{P[n]}</svg>
}
// Ikon aktuator: menyala berwarna dan bergerak (kipas/drum berputar, api berkedip) hanya saat aktuatornya hidup.
const AI={h:['flame','var(--heat)'],f:['fan','var(--s1)'],d:['drum','var(--s2)'],v:['valve','var(--grn)']}
export function Live({k,on}){return <span className={'ai '+k+(on?' on':'')} style={{'--tn':AI[k][1]}}><Icon n={AI[k][0]}/></span>}
// Ikon berkas CSV: kertas abu dengan pita hijau bertuliskan CSV (txt=true). Huruf digambar sebagai garis supaya tidak terpengaruh CSS teks svg.
const C1={page:'#dbe3e8',fold:'#aebcc7',line:'#1fb35f',ear:'#0e6a39',band:'#15874c'}   // berkas depan
const C2={page:'#c3cfd6',fold:'#a3b3bf',line:'#5fc98f',ear:'#1f8a55',band:'#2a9f66'}   // berkas di belakang (ikon "semua")
const C3={page:'#dbe3e8',fold:'#aebcc7',line:'#e8a828',ear:'#8c5b00',band:'#c98a12'}   // berkas raw data (kuning/amber)
const C4={page:'#dbe3e8',fold:'#aebcc7',line:'#38bdf8',ear:'#0369a1',band:'#0284c7'}   // berkas log timbang (biru muda)
const FileArt=({c,txt,raw})=><>
  <path d="M18 5h20l13 13v30a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z" fill={c.page}/><path d="M38 5l13 13H41a3 3 0 0 1-3-3z" fill={c.fold}/>
  <path d="M22 19h12M22 26h20M22 32h20" stroke={c.line} strokeWidth="3" strokeLinecap="round" fill="none"/>
  <rect x="6" y="33" width="12" height="9" rx="3" fill={c.ear}/><rect x="6" y="36" width="52" height="23" rx="5" fill={c.band}/>
  {txt&&<g stroke="#dbe3e8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d="M26 43.6C24.5 41.8 18.6 41.8 18.6 48s5.9 6.2 7.4 4.4"/><path d="M37 44c-1.3-1.8-6.2-1.7-6.2 1.2 0 3.2 6.6 1.7 6.6 5 0 2.9-5.3 3-6.8.8"/><path d="M41.5 42.6 46 53l4.5-10.4"/></g>}
  {raw&&<g stroke="#fff8e0" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d="M16 53V42.6h4.2a2.8 2.8 0 0 1 0 5.6H16m3.2 0 3.6 4.8"/><path d="M26.5 53l3.6-10.4L33.7 53m-5.8-3.4h4.4"/><path d="M37.5 42.6 39.8 53l2.4-7.4L44.6 53l2.3-10.4"/></g>}</>
export const CsvIcon=()=><svg className="csv" viewBox="0 0 64 64" aria-hidden="true"><FileArt c={C1} txt/></svg>
// Ikon "semua CSV": berkas depan + dua berkas miring di belakangnya.
export const CsvAllIcon=()=><svg className="csv all" viewBox="-4 0 72 68" aria-hidden="true">
  <g transform="translate(-9 3) rotate(-12 32 34)"><FileArt c={C2}/></g><g transform="translate(9 3) rotate(12 32 34)"><FileArt c={C2}/></g><FileArt c={C1} txt/></svg>
// Ikon "RAW": berkas dengan pita kuning bertuliskan RAW.
export const CsvRawIcon=()=><svg className="csv all" viewBox="0 0 64 64" aria-hidden="true"><FileArt c={C3} raw/></svg>
// Ikon "CSV log timbang": berkas dengan pita biru muda bertuliskan CSV.
export const CsvWeighIcon=()=><svg className="csv all" viewBox="0 0 64 64" aria-hidden="true"><FileArt c={C4} txt/></svg>
