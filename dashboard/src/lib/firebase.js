// Klien Firebase Realtime Database lewat REST (tanpa library tambahan).
// Login Email/Password; token disegarkan otomatis. Aturan database tetap yang menjaga keamanan: kunci API Firebase memang tidak rahasia.
const E=import.meta.env||{},KEY=E.VITE_FIREBASE_API_KEY,DB=(E.VITE_FIREBASE_DB_URL||'').replace(/\/$/,'')
export const configured=Boolean(KEY&&DB)
const ss={get:k=>{try{return sessionStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{v==null?sessionStorage.removeItem(k):sessionStorage.setItem(k,v)}catch{}}}
let tok=null,exp=0
export const hasSession=()=>Boolean(tok||ss.get('rt'))
export const isGuest=()=>ss.get('guest')==='1'
export const signOut=()=>{tok=null;exp=0;ss.set('rt',null);ss.set('guest',null)}
const keep=(id,rt,sec)=>{tok=id;exp=Date.now()+(Number(sec)-60)*1000;ss.set('rt',rt)}
async function post(url,body,form){
  const r=await fetch(url,{method:'POST',headers:{'Content-Type':form?'application/x-www-form-urlencoded':'application/json'},body:form?new URLSearchParams(body):JSON.stringify(body)})
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error?.message||'HTTP '+r.status);return j}
export async function signIn(email,password){
  const j=await post(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${KEY}`,{email,password,returnSecureToken:true})
  ss.set('guest',null);keep(j.idToken,j.refreshToken,j.expiresIn)}
export async function signInGuest(){
  if(E.VITE_FIREBASE_GUEST_EMAIL&&E.VITE_FIREBASE_GUEST_PASSWORD){
    const j=await post(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${KEY}`,{email:E.VITE_FIREBASE_GUEST_EMAIL,password:E.VITE_FIREBASE_GUEST_PASSWORD,returnSecureToken:true})
    ss.set('guest','1');keep(j.idToken,j.refreshToken,j.expiresIn);return}
  const j=await post(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${KEY}`,{returnSecureToken:true})
  ss.set('guest','1');keep(j.idToken,j.refreshToken,j.expiresIn)}
async function ensure(){
  if(tok&&Date.now()<exp)return
  const rt=ss.get('rt');if(!rt)throw new Error('AUTH')
  try{const j=await post(`https://securetoken.googleapis.com/v1/token?key=${KEY}`,{grant_type:'refresh_token',refresh_token:rt},true);keep(j.id_token,j.refresh_token,j.expires_in)}
  catch(e){if(e instanceof TypeError)throw e;signOut();throw new Error('AUTH')}   // TypeError = jaringan putus, bukan login yang salah
}
async function call(method,path,body,q='',retry=true){
  await ensure()
  const has=body!==undefined
  const r=await fetch(`${DB}/${path}.json?auth=${tok}${q}`,{method,headers:has?{'Content-Type':'application/json'}:undefined,body:has?JSON.stringify(body):undefined})
  if(r.status===401||r.status===403){
    const j=await r.json().catch(()=>null)
    if(/permission denied/i.test(String(j?.error)))throw new Error('DENIED')   // login benar tetapi aturan database menolak
    tok=null;exp=0
    if(retry)return call(method,path,body,q,false)
    throw new Error('AUTH')}
  if(!r.ok)throw new Error('HTTP '+r.status)
  return r.json()}
export const get=(p,q)=>call('GET',p,undefined,q)
export const put=(p,b)=>call('PUT',p,b)
export const patch=(p,b)=>call('PATCH',p,b)
export const del=p=>call('DELETE',p)
export const q$key=extra=>'&orderBy='+encodeURIComponent('"$key"')+extra   // urut menurut kunci (timestamp)
export const qStart=k=>'&startAt='+encodeURIComponent(JSON.stringify(k))
