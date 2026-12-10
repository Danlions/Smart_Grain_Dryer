import {memo,useEffect,useRef} from 'react'
import {AnimatePresence,motion,useMotionValue,useReducedMotion,useSpring,useTransform} from 'motion/react'
import {useTheme} from '../lib/theme'
// Latar digambar SEKALI (lapis siang & malam terpisah), lalu berganti dengan crossfade opacity agar transisi halus.
const M=40
let sd=5;const rnd=()=>(sd=(sd*9301+49297)%233280)/233280
function silo(g,x,base,w,h,night){
  const b=g.createLinearGradient(x-w/2,0,x+w/2,0)
  if(night){b.addColorStop(0,'#697c8c');b.addColorStop(.55,'#425464');b.addColorStop(1,'#24323f')}
  else{b.addColorStop(0,'#f3f6f7');b.addColorStop(.55,'#c4ced4');b.addColorStop(1,'#8d9ba4')}
  g.fillStyle=night?'rgba(4,12,18,.45)':'rgba(20,50,20,.28)';g.beginPath();g.ellipse(x+w*.5,base,w*.95,w*.16,0,0,6.3);g.fill()
  g.fillStyle=b;g.fillRect(x-w/2,base-h,w,h);g.strokeStyle=night?'rgba(140,175,205,.18)':'rgba(60,75,85,.35)';g.lineWidth=1
  for(let y=base-h*.88;y<base;y+=h*.12){g.beginPath();g.moveTo(x-w/2,y);g.lineTo(x+w/2,y);g.stroke()}
  const r=g.createLinearGradient(x-w/2,0,x+w/2,0)
  if(night){r.addColorStop(0,'#694139');r.addColorStop(1,'#3a201b')}
  else{r.addColorStop(0,'#d98a6a');r.addColorStop(1,'#8f4a33')}
  g.fillStyle=r;g.beginPath();g.ellipse(x,base-h,w/2,w*.42,0,Math.PI,0);g.fill();g.fillRect(x-w*.04,base-h-w*.5,w*.08,w*.14)
  g.fillStyle=night?'rgba(255,196,94,.78)':'rgba(40,55,65,.55)';g.fillRect(x-w*.1,base-h*.16,w*.2,h*.16)
}
function hay(g,x,base,w,h,night){
  g.fillStyle=night?'rgba(4,12,18,.4)':'rgba(20,50,20,.25)';g.beginPath();g.ellipse(x+w*.1,base,w*.6,w*.1,0,0,6.3);g.fill()
  const q=g.createLinearGradient(0,base-h,0,base)
  if(night){q.addColorStop(0,'#695830');q.addColorStop(1,'#342a15')}
  else{q.addColorStop(0,'#f2d27e');q.addColorStop(1,'#b98a35')}
  g.fillStyle=q
  g.beginPath();g.moveTo(x-w/2,base);g.bezierCurveTo(x-w/2,base-h*.9,x-w*.22,base-h,x,base-h);g.bezierCurveTo(x+w*.22,base-h,x+w/2,base-h*.9,x+w/2,base);g.closePath();g.fill()
  g.save();g.clip();g.strokeStyle=night?'rgba(20,16,8,.45)':'rgba(120,80,20,.4)';g.lineWidth=1
  for(let i=0;i<40;i++){const px=x+(rnd()-.5)*w,py=base-rnd()*h;g.beginPath();g.moveTo(px,py);g.lineTo(px+(rnd()-.5)*w*.14,py+h*.1);g.stroke()};g.restore()
}
function paintSet(refs,W,H,d,night){
  const hz=H*.46,f0=H*.56
  const G=refs.map(r=>{const c=r.current;c.width=W*d;c.height=H*d;const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);return g})
  sd=5
  let g=G[0],s=g.createLinearGradient(0,0,0,hz)
  if(night){s.addColorStop(0,'#050c1d');s.addColorStop(.55,'#0e2042');s.addColorStop(1,'#1b3860')}
  else{s.addColorStop(0,'#2f86cf');s.addColorStop(1,'#cfe9f5')}
  g.fillStyle=s;g.fillRect(0,0,W,H)
  if(night){
    for(let i=0;i<85;i++){
      const sxp=rnd()*W,syp=rnd()*(hz*.92),sr=.6+rnd()*1.5,al=.35+rnd()*.65
      g.fillStyle=`rgba(235,244,255,${al.toFixed(2)})`
      g.beginPath();g.arc(sxp,syp,sr,0,6.3);g.fill()
    }
  }
  ;[[.12,.2,230],[.45,.34,300],[.74,.14,260],[.9,.42,200]].forEach(([cx,cy,r])=>{const x=cx*W,y=cy*hz,q=g.createRadialGradient(x,y,0,x,y,r)
    if(night){q.addColorStop(0,'rgba(145,178,224,.15)');q.addColorStop(1,'rgba(145,178,224,0)')}
    else{q.addColorStop(0,'rgba(255,255,255,.9)');q.addColorStop(1,'rgba(255,255,255,0)')}
    g.save();g.translate(x,y);g.scale(1,.34);g.translate(-x,-y);g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,6.3);g.fill();g.restore()})
  g=G[1];g.fillStyle=night?'#153028':'#86b06b';g.beginPath();g.moveTo(0,hz);for(let x=0;x<=W;x+=40)g.lineTo(x,hz-10-Math.sin(x*.01)*7-Math.sin(x*.037)*4);g.lineTo(W,hz);g.fill()
  s=g.createLinearGradient(0,hz,0,f0+20)
  if(night){s.addColorStop(0,'#1e4130');s.addColorStop(1,'#163324')}
  else{s.addColorStop(0,'#b5cc6e');s.addColorStop(1,'#a3c25c')}
  g.fillStyle=s;g.fillRect(0,hz,W,f0-hz+20)
  const u=H*.0095;silo(g,W*.8,f0,u*7.5,H*.23,night);silo(g,W*.8+u*8.2,f0,u*6,H*.17,night)
  hay(g,W*.1,f0+8,u*14,u*11,night);hay(g,W*.1+u*13,f0+4,u*10,u*8,night);hay(g,W*.6,f0-4,u*8,u*6.5,night);hay(g,W*.3,f0-8,u*6,u*5,night)
  g=G[2];s=g.createLinearGradient(0,f0,0,H)
  if(night){s.addColorStop(0,'#173623');s.addColorStop(1,'#081910')}
  else{s.addColorStop(0,'#b5cc6e');s.addColorStop(1,'#2f6f26')}
  g.fillStyle=s;g.fillRect(0,f0,W,H-f0);g.lineCap='round'
  for(let r=0;r<22;r++){const k=(r+1)/22,y=f0+(H-f0)*Math.pow(k,1.6),h=H*(.025+k*.17),n=34+r*4
    g.strokeStyle=night?`hsl(${136+k*16},${32+k*12}%,${22-k*11}%)`:`hsl(${78+k*28},${45+k*20}%,${58-k*24}%)`
    g.lineWidth=.8+k*2.4;g.fillStyle=night?'#8f854b':'#f0d56a'
    for(let i=0;i<n;i++){const bx=rnd()*(W+160)-80,b=(rnd()-.35)*h*.28,hh=h*(.75+rnd()*.5);g.beginPath();g.moveTo(bx,y);g.quadraticCurveTo(bx+b*.2,y-hh*.6,bx+b,y-hh);g.stroke();g.beginPath();g.arc(bx+b,y-hh,.8+k*2.2,0,6.3);g.fill()}}
  if(night){
    for(let i=0;i<18;i++){
      const fx=rnd()*W,fy=f0+rnd()*(H-f0)*.85,fg=g.createRadialGradient(fx,fy,0,fx,fy,8)
      fg.addColorStop(0,'rgba(255,228,132,.8)');fg.addColorStop(1,'rgba(255,228,132,0)')
      g.fillStyle=fg;g.beginPath();g.arc(fx,fy,8,0,6.3);g.fill()
    }
  }
}

function Background(){
  const {theme}=useTheme(),night=theme==='night'
  const d0=useRef(),d1=useRef(),d2=useRef(),n0=useRef(),n1=useRef(),n2=useRef(),reduce=useReducedMotion()
  const mx=useMotionValue(0),my=useMotionValue(0),sx=useSpring(mx,{stiffness:50,damping:20}),sy=useSpring(my,{stiffness:50,damping:20})
  const X=[useTransform(sx,v=>v*8),useTransform(sx,v=>v*20),useTransform(sx,v=>v*36)],Y=[useTransform(sy,v=>v*5),useTransform(sy,v=>v*12),useTransform(sy,v=>v*22)]
  useEffect(()=>{
    let tm
    const paint=()=>{
      const W=innerWidth+2*M,H=innerHeight+2*M,d=Math.min(devicePixelRatio||1,1.5)
      paintSet([d0,d1,d2],W,H,d,false)
      paintSet([n0,n1,n2],W,H,d,true)
    }
    const onResize=()=>{clearTimeout(tm);tm=setTimeout(paint,150)}
    const onMove=e=>{mx.set(.5-e.clientX/innerWidth);my.set(.5-e.clientY/innerHeight)}
    paint();addEventListener('resize',onResize);if(!reduce)addEventListener('pointermove',onMove)
    return()=>{clearTimeout(tm);removeEventListener('resize',onResize);removeEventListener('pointermove',onMove)}
  },[reduce])

  const celAnim=reduce?{initial:false,animate:{opacity:1},exit:{opacity:0}}:{initial:{y:240,opacity:0,scale:.72},animate:{y:0,opacity:1,scale:1},exit:{y:240,opacity:0,scale:.72},transition:{duration:1.1,ease:[.22,1,.36,1]}}
  const nc='bg-n'+(night?' on':'')
  return <div className="bg" aria-hidden="true">
    <motion.canvas ref={d0} style={{x:X[0],y:Y[0],zIndex:0}}/>
    <motion.canvas ref={n0} className={nc} style={{x:X[0],y:Y[0],zIndex:0}}/>
    <motion.div className="bg-cel" style={{x:X[0],y:Y[0],zIndex:1}}>
      <AnimatePresence mode="wait">
        {night
          ?<motion.div key="moon" className="cel moon" {...celAnim}>
            <svg viewBox="0 0 120 120"><defs><radialGradient id="mg"><stop offset="0%" stopColor="rgba(190,220,255,.5)"/><stop offset="100%" stopColor="rgba(190,220,255,0)"/></radialGradient></defs>
              <circle cx="60" cy="60" r="56" fill="url(#mg)"/><path d="M68 24a34 34 0 1 0 28 52 27 27 0 0 1-28-52z" fill="#fff0b8"/></svg>
          </motion.div>
          :<motion.div key="sun" className="cel sun" {...celAnim}>
            <svg viewBox="0 0 140 140"><defs><radialGradient id="sg"><stop offset="0%" stopColor="rgba(255,232,125,.9)"/><stop offset="48%" stopColor="rgba(255,210,85,.38)"/><stop offset="100%" stopColor="rgba(255,210,85,0)"/></radialGradient></defs>
              <circle cx="70" cy="70" r="68" fill="url(#sg)"/><circle cx="70" cy="70" r="30" fill="#ffe680"/></svg>
          </motion.div>}
      </AnimatePresence>
    </motion.div>
    <motion.canvas ref={d1} style={{x:X[1],y:Y[1],zIndex:2}}/>
    <motion.canvas ref={n1} className={nc} style={{x:X[1],y:Y[1],zIndex:2}}/>
    <motion.canvas ref={d2} style={{x:X[2],y:Y[2],zIndex:3}}/>
    <motion.canvas ref={n2} className={nc} style={{x:X[2],y:Y[2],zIndex:3}}/>
  </div>
}
export default memo(Background)
