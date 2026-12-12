// Umpan balik suara ringan berbasis Web Audio API (tanpa berkas eksternal).
let ctx=null
function ac(){
  try{
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return null
    if(!ctx)ctx=new C()
    if(ctx.state==='suspended')ctx.resume()
    return ctx
  }catch{return null}
}
export const unlockAudio=()=>{ac()}
function tone(freq,start,dur,vol=0.1,type='sine',endFreq=null){
  const c=ac();if(!c)return
  try{
    const t=c.currentTime+start,o=c.createOscillator(),g=c.createGain()
    o.type=type;o.frequency.setValueAtTime(freq,t)
    if(endFreq)o.frequency.exponentialRampToValueAtTime(endFreq,t+dur)
    g.gain.setValueAtTime(0.0001,t)
    g.gain.exponentialRampToValueAtTime(vol,t+0.012)
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur)
    o.connect(g);g.connect(c.destination)
    o.start(t);o.stop(t+dur+0.02)
  }catch{}
}
export function playTap(){tone(740,0,0.045,0.06,'sine',520)}
export function playSuccess(){tone(523.25,0,0.1,0.11,'triangle');tone(783.99,0.09,0.16,0.12,'triangle')}
export function playWarn(){tone(440,0,0.1,0.1,'triangle');tone(329.63,0.09,0.16,0.1,'triangle')}
export function playAlarm(){
  for(let k=0;k<6;k++){const b=k*0.68;tone(880,b,0.22,0.24,'triangle');tone(1174.66,b+0.24,0.22,0.24,'triangle')}
}
