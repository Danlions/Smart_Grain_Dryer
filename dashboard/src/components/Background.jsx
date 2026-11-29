import {memo,useEffect,useRef} from 'react'
import {motion,useMotionValue,useReducedMotion,useSpring,useTransform} from 'motion/react'
// Latar digambar SEKALI (tidak ada animasi terus-menerus), jadi ringan. Tiga lapis (langit, desa, sawah)
// bergeser sedikit berlawanan arah mouse: efek parallax, lapis yang lebih dekat bergeser lebih jauh.
// Pergeseran memakai transform, yang diproses GPU tanpa menggambar ulang kanvas.
const M=40
let sd=5;const rnd=()=>(sd=(sd*9301+49297)%233280)/233280
function silo(g,x,base,w,h){
  const b=g.createLinearGradient(x-w/2,0,x+w/2,0);b.addColorStop(0,'#f3f6f7');b.addColorStop(.55,'#c4ced4');b.addColorStop(1,'#8d9ba4')
  g.fillStyle='rgba(20,50,20,.28)';g.beginPath();g.ellipse(x+w*.5,base,w*.95,w*.16,0,0,6.3);g.fill()
  g.fillStyle=b;g.fillRect(x-w/2,base-h,w,h);g.strokeStyle='rgba(60,75,85,.35)';g.lineWidth=1
  for(let y=base-h*.88;y<base;y+=h*.12){g.beginPath();g.moveTo(x-w/2,y);g.lineTo(x+w/2,y);g.stroke()}
  const r=g.createLinearGradient(x-w/2,0,x+w/2,0);r.addColorStop(0,'#d98a6a');r.addColorStop(1,'#8f4a33')
  g.fillStyle=r;g.beginPath();g.ellipse(x,base-h,w/2,w*.42,0,Math.PI,0);g.fill();g.fillRect(x-w*.04,base-h-w*.5,w*.08,w*.14)
  g.fillStyle='rgba(40,55,65,.55)';g.fillRect(x-w*.1,base-h*.16,w*.2,h*.16)
}
function hay(g,x,base,w,h){
  g.fillStyle='rgba(20,50,20,.25)';g.beginPath();g.ellipse(x+w*.1,base,w*.6,w*.1,0,0,6.3);g.fill()
  const q=g.createLinearGradient(0,base-h,0,base);q.addColorStop(0,'#f2d27e');q.addColorStop(1,'#b98a35');g.fillStyle=q
  g.beginPath();g.moveTo(x-w/2,base);g.bezierCurveTo(x-w/2,base-h*.9,x-w*.22,base-h,x,base-h);g.bezierCurveTo(x+w*.22,base-h,x+w/2,base-h*.9,x+w/2,base);g.closePath();g.fill()
  g.save();g.clip();g.strokeStyle='rgba(120,80,20,.4)';g.lineWidth=1
  for(let i=0;i<40;i++){const px=x+(rnd()-.5)*w,py=base-rnd()*h;g.beginPath();g.moveTo(px,py);g.lineTo(px+(rnd()-.5)*w*.14,py+h*.1);g.stroke()};g.restore()
}
function Background(){
  const r0=useRef(),r1=useRef(),r2=useRef(),reduce=useReducedMotion()
  const mx=useMotionValue(0),my=useMotionValue(0),sx=useSpring(mx,{stiffness:50,damping:20}),sy=useSpring(my,{stiffness:50,damping:20})
  const X=[useTransform(sx,v=>v*8),useTransform(sx,v=>v*20),useTransform(sx,v=>v*36)],Y=[useTransform(sy,v=>v*5),useTransform(sy,v=>v*12),useTransform(sy,v=>v*22)]
  useEffect(()=>{
    let tm
    const paint=()=>{
      const W=innerWidth+2*M,H=innerHeight+2*M,d=Math.min(devicePixelRatio||1,1.5),hz=H*.46,f0=H*.56,G=[r0,r1,r2].map(r=>{const c=r.current;c.width=W*d;c.height=H*d;const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);return g})
      sd=5
      // lapis 0: langit dan awan
      let g=G[0],s=g.createLinearGradient(0,0,0,hz);s.addColorStop(0,'#2f86cf');s.addColorStop(1,'#cfe9f5');g.fillStyle=s;g.fillRect(0,0,W,H)
      ;[[.12,.2,230],[.45,.34,300],[.74,.14,260],[.9,.42,200]].forEach(([cx,cy,r])=>{const x=cx*W,y=cy*hz,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,255,255,.9)');q.addColorStop(1,'rgba(255,255,255,0)')
        g.save();g.translate(x,y);g.scale(1,.34);g.translate(-x,-y);g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,6.3);g.fill();g.restore()})
      // lapis 1: bukit, tanah jauh, silo, tumpukan jerami
      g=G[1];g.fillStyle='#86b06b';g.beginPath();g.moveTo(0,hz);for(let x=0;x<=W;x+=40)g.lineTo(x,hz-10-Math.sin(x*.01)*7-Math.sin(x*.037)*4);g.lineTo(W,hz);g.fill()
      s=g.createLinearGradient(0,hz,0,f0+20);s.addColorStop(0,'#b5cc6e');s.addColorStop(1,'#a3c25c');g.fillStyle=s;g.fillRect(0,hz,W,f0-hz+20)
      const u=H*.0095;silo(g,W*.8,f0,u*7.5,H*.23);silo(g,W*.8+u*8.2,f0,u*6,H*.17)
      hay(g,W*.1,f0+8,u*14,u*11);hay(g,W*.1+u*13,f0+4,u*10,u*8);hay(g,W*.6,f0-4,u*8,u*6.5);hay(g,W*.3,f0-8,u*6,u*5)
      // lapis 2: barisan padi (statis)
      g=G[2];s=g.createLinearGradient(0,f0,0,H);s.addColorStop(0,'#b5cc6e');s.addColorStop(1,'#2f6f26');g.fillStyle=s;g.fillRect(0,f0,W,H-f0);g.lineCap='round'
      for(let r=0;r<22;r++){const k=(r+1)/22,y=f0+(H-f0)*Math.pow(k,1.6),h=H*(.025+k*.17),n=34+r*4
        g.strokeStyle=`hsl(${78+k*28},${45+k*20}%,${58-k*24}%)`;g.lineWidth=.8+k*2.4;g.fillStyle='#f0d56a'
        for(let i=0;i<n;i++){const bx=rnd()*(W+160)-80,b=(rnd()-.35)*h*.28,hh=h*(.75+rnd()*.5);g.beginPath();g.moveTo(bx,y);g.quadraticCurveTo(bx+b*.2,y-hh*.6,bx+b,y-hh);g.stroke();g.beginPath();g.arc(bx+b,y-hh,.8+k*2.2,0,6.3);g.fill()}}
    }
    const onResize=()=>{clearTimeout(tm);tm=setTimeout(paint,150)}
    const onMove=e=>{mx.set(.5-e.clientX/innerWidth);my.set(.5-e.clientY/innerHeight)}
    paint();addEventListener('resize',onResize);if(!reduce)addEventListener('pointermove',onMove)
    return()=>{clearTimeout(tm);removeEventListener('resize',onResize);removeEventListener('pointermove',onMove)}
  },[reduce])
  return <div className="bg" aria-hidden="true">{[r0,r1,r2].map((r,i)=><motion.canvas key={i} ref={r} style={{x:X[i],y:Y[i]}}/>)}</div>
}
export default memo(Background)
