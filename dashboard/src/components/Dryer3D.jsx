import {useEffect,useRef,useState} from 'react'
import * as THREE from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {useT} from '../lib/i18n'

// Penampil 3D mesin pengering berbasis Three.js: memuat /dryer.glb dan menggerakkan drum, pinion, blower keong,
// pendaran heater, serta partikel aliran udara sesuai status aktuator secara langsung.
export default function Dryer3D({S,resetSig}){
  const t=useT(),hostRef=useRef(null),stateRef=useRef(S),ctrlRef=useRef(null),camRef=useRef(null)
  const [status,setStatus]=useState('load')
  stateRef.current=S

  useEffect(()=>{
    const ctrl=ctrlRef.current,cam=camRef.current
    if(!ctrl||!cam)return
    cam.position.set(1.65,1.05,1.85)
    ctrl.target.set(0,0.02,0)
    ctrl.update()
  },[resetSig])

  useEffect(()=>{
    const el=hostRef.current
    if(!el)return
    let dead=false,raf=0,ro=null
    const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches

    const scene=new THREE.Scene()
    const cam=new THREE.PerspectiveCamera(40,(el.clientWidth||640)/(el.clientHeight||400),0.05,50)
    cam.position.set(1.65,1.05,1.85)
    camRef.current=cam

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
    ctrl.minDistance=0.9
    ctrl.maxDistance=5.0
    ctrl.maxPolarAngle=Math.PI*0.52
    ctrl.target.set(0,0.02,0)
    ctrl.update()
    ctrlRef.current=ctrl

    scene.add(new THREE.HemisphereLight(0xd9eefc,0x102836,1.15))
    const key=new THREE.DirectionalLight(0xffffff,2.1)
    key.position.set(2.5,3.8,2.8)
    scene.add(key)
    const rim=new THREE.DirectionalLight(0x88ccff,0.85)
    rim.position.set(-2.5,1.8,-2.2)
    scene.add(rim)

    const heatLight=new THREE.PointLight(0xff5518,0,1.2,2)
    scene.add(heatLight)

    // Lantai samar sebagai pijakan visual
    const grid=new THREE.GridHelper(3.4,14,0x3a647a,0x1a3a4a)
    grid.position.y=-0.46
    grid.material.opacity=0.35
    grid.material.transparent=true
    scene.add(grid)

    let drumPivot=null,pinionPivot=null,impellerPivot=null,coilMats=[]
    let airPts=null,airPos=null,airMeta=null,airMat=null

    const boxCenter=obj=>{
      const b=new THREE.Box3().setFromObject(obj)
      return b.getCenter(new THREE.Vector3())
    }
    const reparentPivot=(root,nodes,pivotPoint)=>{
      const g=new THREE.Group()
      g.position.copy(pivotPoint)
      root.add(g)
      for(const n of nodes){
        if(!n)continue
        n.position.sub(pivotPoint)
        g.add(n)
      }
      return g
    }

    new GLTFLoader().load('/dryer.glb',gltf=>{
      if(dead)return
      const root=gltf.scene
      root.updateMatrixWorld(true)

      const fullBox=new THREE.Box3().setFromObject(root)
      const fullSize=fullBox.getSize(new THREE.Vector3())
      const fullCenter=fullBox.getCenter(new THREE.Vector3())
      const sc=2.45/Math.max(fullSize.x,fullSize.y,fullSize.z,0.001)

      const drumBody=root.getObjectByName('drum_body')
      const drumGrain=root.getObjectByName('drum_grain')
      const drumGear=root.getObjectByName('drum_gear')
      const pinion=root.getObjectByName('motor_pinion')
      const impeller=root.getObjectByName('blower_impeller')
      const heaterCoil=root.getObjectByName('heater_coil')

      if(drumGear){
        const dc=boxCenter(drumGear)
        const drumAxisPt=new THREE.Vector3(0,dc.y,dc.z)
        drumPivot=reparentPivot(root,[drumBody,drumGrain,drumGear],drumAxisPt)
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

      // Partikel aliran udara dari blower keong -> heater -> masuk ke drum (+X ke -X)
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

    let lastT=performance.now(),glow=0,flow=0
    const tick=now=>{
      if(dead)return
      const dt=Math.min(0.05,(now-lastT)/1000)
      lastT=now
      const cur=stateRef.current||{}
      const dOn=Boolean(cur.d),fOn=Boolean(cur.f),hOn=Boolean(cur.h)

      if(!reduce){
        if(dOn&&drumPivot){
          const rpm=cur.rpm>0?cur.rpm:24
          const radS=(rpm/60)*Math.PI*2*0.35
          drumPivot.rotation.x+=radS*dt
          if(pinionPivot)pinionPivot.rotation.x-=radS*1.8*dt
        }
        if(fOn&&impellerPivot){
          impellerPivot.rotation.z+=18*dt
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
              x=0.355-q*0.05
              y=0.235+q*0.03+Math.sin(p.ang+u*10)*0.008
              z=Math.cos(p.ang+u*10)*0.008
            }else if(u<0.55){
              const q=(u-0.25)/0.30
              x=0.305-q*0.115
              y=0.265+Math.sin(p.ang)*p.rad
              z=Math.cos(p.ang)*p.rad
            }else{
              const q=(u-0.55)/0.45
              x=0.190-q*0.33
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
      raf=requestAnimationFrame(tick)
    }
    raf=requestAnimationFrame(tick)

    return()=>{
      dead=true
      cancelAnimationFrame(raf)
      if(ro)ro.disconnect()
      ctrl.dispose()
      ren.dispose()
      if(ren.domElement.parentNode===el)el.removeChild(ren.domElement)
    }
  },[])

  return <div ref={hostRef} className="v3d">
    {status!=='ready'&&<div className="v3d-ov"><span>{t(status==='err'?'m3.err':'m3.ld')}</span></div>}
  </div>
}
