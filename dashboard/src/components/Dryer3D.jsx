import {useEffect,useRef,useState} from 'react'
import {AnimatePresence,motion} from 'motion/react'
import * as THREE from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {useT} from '../lib/i18n'
import {sensors} from '../lib/sim'
import dryerUrl from '../assets/dryer.glb?url'

const DEF_CAM=new THREE.Vector3(1.55,1.15,1.95),DEF_TGT=new THREE.Vector3(0.02,0.02,0)
const HOTSPOTS=[
  {id:'drum',p:new THREE.Vector3(0,0.34,0.04)},
  {id:'sht',p:new THREE.Vector3(0,0.285,0)},
  {id:'moist',p:new THREE.Vector3(-0.02,0.23,0)},
  {id:'motor',p:new THREE.Vector3(0.24,0.28,-0.04)},
  {id:'rollers',p:new THREE.Vector3(-0.17,0.17,0.09)},
  {id:'heater',p:new THREE.Vector3(-0.262,0.255,0.05)},
  {id:'blower',p:new THREE.Vector3(-0.360,0.235,0)},
  {id:'psu',p:new THREE.Vector3(0.32,0.22,0.08)},
  {id:'frame',p:new THREE.Vector3(0,0.125,0.10)}
]

function drawLcd(ctx,S){
  const W=512,H=320
  ctx.fillStyle='#061b24'
  ctx.fillRect(0,0,W,H)
  ctx.strokeStyle='#1c5d78'
  ctx.lineWidth=4
  ctx.strokeRect(8,8,W-16,H-16)

  ctx.fillStyle='#0b2b38'
  ctx.fillRect(10,10,W-20,42)
  ctx.fillStyle='#8fd8f8'
  ctx.font='bold 18px system-ui, sans-serif'
  ctx.fillText('SMART GRAIN DRYER',22,37)
  ctx.fillStyle=S.live?'#3ddc97':'#f2c14e'
  ctx.font='bold 15px system-ui, sans-serif'
  ctx.textAlign='right'
  ctx.fillText(S.live?'LIVE':'SIM',W-22,37)
  ctx.textAlign='left'

  const sr=S.live?{T:S.sT||[null,null,null],R:S.sR||[null,null,null]}:sensors(S)
  for(let i=0;i<3;i++){
    const y=66+i*56
    ctx.fillStyle='#0c2633'
    ctx.fillRect(20,y,252,46)
    ctx.strokeStyle='#1a485d'
    ctx.lineWidth=1.5
    ctx.strokeRect(20,y,252,46)
    const tv=sr.T[i],rv=sr.R[i]
    ctx.fillStyle='#8bb2c4'
    ctx.font='bold 16px system-ui, sans-serif'
    ctx.fillText('S'+(i+1),32,y+29)
    ctx.fillStyle=tv==null?'#6c8b99':'#ffd089'
    ctx.font='bold 20px monospace'
    ctx.fillText(tv==null?'--.-°C':tv.toFixed(1)+'°C',72,y+30)
    ctx.fillStyle=rv==null?'#6c8b99':'#7ce2ff'
    ctx.textAlign='right'
    ctx.fillText(rv==null?'--%':Math.round(rv)+'%',260,y+30)
    ctx.textAlign='left'
  }

  const noM=S.live&&S.H.length===0&&S.lastM==null
  const mTxt=noM?'--.-%':(S.M!=null?S.M.toFixed(1)+'%':'--.-%')
  const rpmVal=S.live?Math.round(S.rpm||0):(S.d?30:0)

  ctx.fillStyle='#0c2633'
  ctx.fillRect(288,66,204,76)
  ctx.strokeStyle='#1a485d'
  ctx.strokeRect(288,66,204,76)
  ctx.fillStyle='#8bb2c4'
  ctx.font='bold 14px system-ui, sans-serif'
  ctx.fillText('MOISTURE',302,90)
  ctx.fillStyle='#f2c14e'
  ctx.font='bold 34px monospace'
  ctx.fillText(mTxt,302,128)

  ctx.fillStyle='#0c2633'
  ctx.fillRect(288,154,204,70)
  ctx.strokeStyle='#1a485d'
  ctx.strokeRect(288,154,204,70)
  ctx.fillStyle='#8bb2c4'
  ctx.font='bold 14px system-ui, sans-serif'
  ctx.fillText('DRUM RPM',302,178)
  ctx.fillStyle='#6cf0b8'
  ctx.font='bold 30px monospace'
  ctx.fillText(rpmVal+' rpm',302,212)

  const pills=[['HTR',S.h,'#ff7a45'],['FAN',S.f,'#5ec8ff'],['DRM',S.d,'#3ddc97']]
  pills.forEach(([lbl,on,col],idx)=>{
    const x=20+idx*160,y=246
    ctx.fillStyle=on?col+'33':'#0b222d'
    ctx.fillRect(x,y,150,48)
    ctx.strokeStyle=on?col:'#1a485d'
    ctx.lineWidth=2
    ctx.strokeRect(x,y,150,48)
    ctx.fillStyle=on?col:'#6c8b99'
    ctx.font='bold 18px system-ui, sans-serif'
    ctx.fillText(lbl+': '+(on?'ON':'OFF'),x+20,y+30)
  })
}

// Penampil 3D Prototype berbasis Three.js: memuat /dryer.glb, tutup drum lengkung otomatis,
// drum/gear/pinion, blower keong, koil heater, aliran udara, Mini LCD dinamis, serta titik info smooth.
export default function Dryer3D({S,resetSig,showInfo}){
  const t=useT(),hostRef=useRef(null),stateRef=useRef(S),infoRef=useRef(showInfo),resetRef=useRef(false)
  const dotRefs=useRef([]),lcdRef=useRef(null)
  const [status,setStatus]=useState('load'),[sel,setSel]=useState(null)
  stateRef.current=S
  infoRef.current=showInfo

  useEffect(()=>{if(!showInfo)setSel(null)},[showInfo])
  useEffect(()=>{if(resetSig>0)resetRef.current=true},[resetSig])

  useEffect(()=>{
    const lcd=lcdRef.current
    if(!lcd)return
    drawLcd(lcd.ctx,S)
    lcd.tex.needsUpdate=true
  },[S.sT,S.sR,S.M,S.rpm,S.h,S.f,S.d,S.H?.length,S.lastM,S.live])

  useEffect(()=>{
    const el=hostRef.current
    if(!el)return
    let dead=false,raf=0,ro=null
    const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches

    const scene=new THREE.Scene()
    const cam=new THREE.PerspectiveCamera(40,(el.clientWidth||640)/(el.clientHeight||400),0.05,50)
    cam.position.copy(DEF_CAM)

    const ren=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})
    ren.setPixelRatio(Math.min(window.devicePixelRatio||1,2))
    ren.setSize(el.clientWidth||640,el.clientHeight||400)
    ren.outputColorSpace=THREE.SRGBColorSpace
    ren.toneMapping=THREE.ACESFilmicToneMapping
    ren.toneMappingExposure=1.15
    el.appendChild(ren.domElement)

    const ctrl=new OrbitControls(cam,ren.domElement)
    ctrl.enableDamping=true
    ctrl.dampingFactor=0.07
    ctrl.minDistance=0.85
    ctrl.maxDistance=5.0
    ctrl.maxPolarAngle=Math.PI*0.52
    ctrl.target.copy(DEF_TGT)
    ctrl.update()
    const cancelReset=()=>{resetRef.current=false}
    ctrl.addEventListener('start',cancelReset)

    scene.add(new THREE.HemisphereLight(0xd9eefc,0x102836,1.15))
    const key=new THREE.DirectionalLight(0xffffff,2.1)
    key.position.set(2.5,3.8,2.8)
    scene.add(key)
    const rim=new THREE.DirectionalLight(0x88ccff,0.85)
    rim.position.set(-2.5,1.8,-2.2)
    scene.add(rim)

    const heatLight=new THREE.PointLight(0xff5518,0,1.2,2)
    scene.add(heatLight)

    const grid=new THREE.GridHelper(3.4,14,0x3a647a,0x1a3a4a)
    grid.position.y=-0.46
    grid.material.opacity=0.35
    grid.material.transparent=true
    scene.add(grid)

    const lcdCan=document.createElement('canvas')
    lcdCan.width=512;lcdCan.height=320
    const lcdCtx=lcdCan.getContext('2d')
    const lcdTex=new THREE.CanvasTexture(lcdCan)
    lcdTex.colorSpace=THREE.SRGBColorSpace
    drawLcd(lcdCtx,stateRef.current)
    lcdTex.needsUpdate=true
    lcdRef.current={ctx:lcdCtx,tex:lcdTex}

    let modelRoot=null,drumPivot=null,lidPivot=null,latchL=null,latchR=null,latchL0=0,latchR0=0,pinionPivot=null,impellerPivot=null,coilMats=[]
    let airPts=null,airPos=null,airMeta=null,airMat=null
    const projV=new THREE.Vector3()

    const boxCenter=obj=>{
      const b=new THREE.Box3().setFromObject(obj)
      return b.getCenter(new THREE.Vector3())
    }
    const reparentPivot=(parent,nodes,pivotPoint)=>{
      const g=new THREE.Group()
      g.position.copy(pivotPoint)
      parent.add(g)
      for(const n of nodes){
        if(!n)continue
        n.position.sub(pivotPoint)
        g.add(n)
      }
      return g
    }

    new GLTFLoader().load(dryerUrl,gltf=>{
      if(dead)return
      const root=gltf.scene
      modelRoot=root
      root.updateMatrixWorld(true)

      const fullBox=new THREE.Box3().setFromObject(root)
      const fullSize=fullBox.getSize(new THREE.Vector3())
      const fullCenter=fullBox.getCenter(new THREE.Vector3())
      const sc=2.45/Math.max(fullSize.x,fullSize.y,fullSize.z,0.001)

      const drumBody=root.getObjectByName('drum_body')
      const drumGrain=root.getObjectByName('drum_grain')
      const drumGear=root.getObjectByName('drum_gear')
      const drumLid=root.getObjectByName('drum_lid')
      latchL=root.getObjectByName('drum_latch_l')
      latchR=root.getObjectByName('drum_latch_r')
      const pinion=root.getObjectByName('motor_pinion')
      const impeller=root.getObjectByName('blower_impeller')
      const heaterCoil=root.getObjectByName('heater_coil')
      const lcdScreen=root.getObjectByName('lcd_screen')

      if(drumGear){
        const dc=boxCenter(drumGear)
        const drumAxisPt=new THREE.Vector3(0,dc.y,dc.z)
        drumPivot=reparentPivot(root,[drumBody,drumGrain,drumGear,latchL,latchR],drumAxisPt)
        if(latchL)latchL0=latchL.position.x
        if(latchR)latchR0=latchR.position.x
        if(drumLid){
          // Engsel tutup lengkung tepat di (0, -21.5 mm, 362.7 mm) Sculta -> (0, 0.3627, 0.0215) glTF
          const hy=0.3627,hz=0.0215,hOff=new THREE.Vector3(0,hy,hz)
          lidPivot=new THREE.Group()
          lidPivot.position.set(0,hy-drumAxisPt.y,hz-drumAxisPt.z)
          drumPivot.add(lidPivot)
          drumLid.position.sub(hOff)
          lidPivot.add(drumLid)
        }
      }
      if(pinion){
        const pc=boxCenter(pinion)
        pinionPivot=reparentPivot(root,[pinion],pc)
      }
      if(impeller){
        const ic=boxCenter(impeller)
        impellerPivot=reparentPivot(root,[impeller],ic)
      }
      if(heaterCoil){
        heaterCoil.traverse(o=>{
          if(o.isMesh&&o.material){
            o.material=o.material.clone()
            o.material.emissive=new THREE.Color(0xff4d0a)
            o.material.emissiveIntensity=0.05
            coilMats.push(o.material)
          }
        })
        const hc=boxCenter(heaterCoil)
        heatLight.position.copy(hc).sub(fullCenter).multiplyScalar(sc)
      }
      if(lcdScreen){
        const lc=boxCenter(lcdScreen)
        const plane=new THREE.Mesh(
          new THREE.PlaneGeometry(0.078,0.048),
          new THREE.MeshBasicMaterial({map:lcdTex})
        )
        plane.rotation.set(-35*Math.PI/180,0,0)
        plane.position.set(lc.x,lc.y+0.5736*0.0024,lc.z+0.8192*0.0024)
        root.add(plane)
      }

      const N=48
      airPos=new Float32Array(N*3)
      airMeta=Array.from({length:N},(_,i)=>({t:i/N,ang:(i*2.39996)%(Math.PI*2),rad:0.006+(i%5)*0.004}))
      const geo=new THREE.BufferGeometry()
      geo.setAttribute('position',new THREE.BufferAttribute(airPos,3))
      airMat=new THREE.PointsMaterial({color:0x5ec8ff,size:0.042,transparent:true,opacity:0,depthWrite:false})
      airPts=new THREE.Points(geo,airMat)
      root.add(airPts)

      root.scale.setScalar(sc)
      root.position.copy(fullCenter).multiplyScalar(-sc)
      grid.position.y=-(fullSize.y*sc)/2
      scene.add(root)
      setStatus('ready')
    },undefined,()=>{if(!dead)setStatus('err')})

    ro=new ResizeObserver(()=>{
      if(!el)return
      const w=el.clientWidth||640,h=el.clientHeight||400
      cam.aspect=w/h
      cam.updateProjectionMatrix()
      ren.setSize(w,h)
    })
    ro.observe(el)

    const initRun=Boolean(stateRef.current?.d||stateRef.current?.h||stateRef.current?.f||stateRef.current?.active)
    let lastT=performance.now(),glow=0,flow=0,lidAngle=initRun?0:-0.95
    const tick=now=>{
      if(dead)return
      const dt=Math.min(0.05,(now-lastT)/1000)
      lastT=now
      const cur=stateRef.current||{}
      const dOn=Boolean(cur.d),fOn=Boolean(cur.f),hOn=Boolean(cur.h),running=dOn||fOn||hOn||Boolean(cur.active)

      if(resetRef.current){
        if(reduce){
          cam.position.copy(DEF_CAM);ctrl.target.copy(DEF_TGT);resetRef.current=false
        }else{
          const k=Math.min(1,dt*8)
          cam.position.lerp(DEF_CAM,k)
          ctrl.target.lerp(DEF_TGT,k)
          if(cam.position.distanceTo(DEF_CAM)<0.01&&ctrl.target.distanceTo(DEF_TGT)<0.01){
            cam.position.copy(DEF_CAM);ctrl.target.copy(DEF_TGT);resetRef.current=false
          }
        }
      }

      if(lidPivot){
        const targetLid=running?0:-0.95
        if(reduce)lidAngle=targetLid
        else lidAngle+=(targetLid-lidAngle)*Math.min(1,dt*7)
        lidPivot.rotation.x=lidAngle
        const slide=Math.max(0,Math.min(1,-lidAngle/0.95))*0.012
        if(latchL)latchL.position.x=latchL0-slide
        if(latchR)latchR.position.x=latchR0+slide
      }

      if(!reduce){
        if(dOn&&drumPivot){
          const rpm=cur.rpm>0?cur.rpm:24
          const radS=(rpm/60)*Math.PI*2*0.35
          drumPivot.rotation.x+=radS*dt
          if(pinionPivot)pinionPivot.rotation.x-=radS*1.8*dt
        }else if(!dOn&&drumPivot){
          const rem=drumPivot.rotation.x%(Math.PI*2)
          drumPivot.rotation.x=rem>Math.PI?rem-Math.PI*2:rem
          drumPivot.rotation.x+=(0-drumPivot.rotation.x)*Math.min(1,dt*4)
        }
        if(fOn&&impellerPivot){
          impellerPivot.rotation.y+=18*dt
        }
      }

      const targetGlow=hOn?1:0
      glow+=(targetGlow-glow)*Math.min(1,dt*6)
      const pulse=hOn&&!reduce?0.25*Math.sin(now*0.006):0
      const em=0.05+glow*(2.1+pulse)
      for(const m of coilMats)m.emissiveIntensity=em
      heatLight.intensity=glow*(2.4+pulse)

      if(airPts&&airPos&&airMeta&&airMat){
        const targetFlow=fOn?1:0
        flow+=(targetFlow-flow)*Math.min(1,dt*5)
        airMat.opacity=flow*0.85
        airMat.color.setHex(hOn?0xff8438:0x5ec8ff)
        if(flow>0.02&&!reduce){
          for(let i=0;i<airMeta.length;i++){
            const p=airMeta[i]
            p.t=(p.t+dt*0.75)%1
            const u=p.t
            let x,y,z
            if(u<0.25){
              const q=u/0.25
              x=-0.360+q*0.054
              y=0.226+q*0.029+Math.sin(p.ang+u*10)*0.006
              z=Math.cos(p.ang+u*10)*0.008
            }else if(u<0.55){
              const q=(u-0.25)/0.30
              x=-0.306+q*0.116
              y=0.255+Math.sin(p.ang)*p.rad
              z=Math.cos(p.ang)*p.rad
            }else{
              const q=(u-0.55)/0.45
              x=-0.190+q*0.33
              const r=p.rad*(1+q*3.2)
              y=0.265+Math.sin(p.ang+q*6)*r
              z=Math.cos(p.ang+q*6)*r
            }
            airPos[i*3]=x;airPos[i*3+1]=y;airPos[i*3+2]=z
          }
          airPts.geometry.attributes.position.needsUpdate=true
        }
      }

      ctrl.update()
      ren.render(scene,cam)

      if(modelRoot&&infoRef.current){
        for(let i=0;i<HOTSPOTS.length;i++){
          const pin=dotRefs.current[i]
          if(!pin)continue
          projV.copy(HOTSPOTS[i].p)
          modelRoot.localToWorld(projV)
          projV.project(cam)
          const vis=projV.z>=-1&&projV.z<=1
          pin.style.opacity=vis?'1':'0'
          pin.style.pointerEvents=vis?'auto':'none'
          pin.style.left=((projV.x*0.5+0.5)*100)+'%'
          pin.style.top=((-projV.y*0.5+0.5)*100)+'%'
        }
      }

      raf=requestAnimationFrame(tick)
    }
    raf=requestAnimationFrame(tick)

    return()=>{
      dead=true
      cancelAnimationFrame(raf)
      if(ro)ro.disconnect()
      ctrl.removeEventListener('start',cancelReset)
      ctrl.dispose()
      lcdTex.dispose()
      ren.dispose()
      if(ren.domElement.parentNode===el)el.removeChild(ren.domElement)
    }
  },[])

  return <div ref={hostRef} className="v3d">
    {status!=='ready'&&<div className="v3d-ov"><span>{t(status==='err'?'m3.err':'m3.ld')}</span></div>}
    <AnimatePresence>
      {status==='ready'&&showInfo&&<motion.div className="v3d-dots" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:0.18}}>
        {HOTSPOTS.map((h,i)=><div key={h.id} ref={r=>dotRefs.current[i]=r} className="v3d-pin">
          <motion.button type="button" className={'v3d-dot'+(sel===h.id?' on':'')} aria-label={t('hp.'+h.id)}
            initial={{scale:0,opacity:0}} animate={{scale:1,opacity:1}} exit={{scale:0,opacity:0}}
            transition={{type:'spring',stiffness:420,damping:24,delay:i*0.035}}
            whileHover={{scale:1.15}} whileTap={{scale:0.92}}
            onClick={()=>setSel(s=>s===h.id?null:h.id)}>{i+1}</motion.button>
        </div>)}
      </motion.div>}
    </AnimatePresence>
    <AnimatePresence mode="wait">
      {sel&&showInfo&&<motion.div key={sel} className="v3d-tip" role="status"
        initial={{opacity:0,y:12,scale:0.97}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:8,scale:0.97}}
        transition={{duration:0.22,ease:[0.22,1,0.36,1]}}>
        <div><b>{t('hp.'+sel)}</b><p className="mut">{t('hp.'+sel+'.d')}</p></div>
        <button type="button" className="b sm" aria-label={t('ss.no')} onClick={()=>setSel(null)}>×</button>
      </motion.div>}
    </AnimatePresence>
  </div>
}
