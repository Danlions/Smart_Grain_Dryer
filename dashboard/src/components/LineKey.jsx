// Contoh garis berwarna untuk legenda, supaya pembaca mencocokkan warna dan pola, bukan hanya membaca teks.
export default function LineKey({c,da='',w=3,children}){
  return <span className="k"><svg width="30" height="10" aria-hidden="true" style={{width:30,height:10,flex:'none'}}><line x1="2" x2="28" y1="5" y2="5" stroke={c} strokeWidth={w} strokeDasharray={da} strokeLinecap="round"/></svg>{children}</span>
}
