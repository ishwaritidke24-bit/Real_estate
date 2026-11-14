import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF, useProgress } from '@react-three/drei'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { route, lookAtRoute, walkT, WALK_START } from './journey'

const clamp=THREE.MathUtils.clamp
const smooth=(a:number,b:number,x:number)=>THREE.MathUtils.smoothstep(x,a,b)
type Props={progress:React.RefObject<number>;selected:number;onReady:()=>void;onLoad:(n:number)=>void;reduced:boolean}
function prepare(source:THREE.Group, unique=false) {
 const clone=source.clone(true)
 clone.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;if(unique)o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone()}})
 return clone
}
function Lighting({progress}:{progress:React.RefObject<number>}){
 const {gl,scene}=useThree()
 const ambient=useRef<THREE.AmbientLight>(null),hemi=useRef<THREE.HemisphereLight>(null),sun=useRef<THREE.DirectionalLight>(null)
 useFrame(()=>{const inside=smooth(.46,.50,progress.current);if(ambient.current)ambient.current.intensity=THREE.MathUtils.lerp(.24,.10,inside);if(hemi.current)hemi.current.intensity=THREE.MathUtils.lerp(.75,.24,inside);if(sun.current)sun.current.intensity=THREE.MathUtils.lerp(2.4,.55,inside)})
 useEffect(()=>{
  const pmrem=new THREE.PMREMGenerator(gl), env=new RoomEnvironment();const result=pmrem.fromScene(env,.04)
  scene.environment=result.texture;scene.environmentIntensity=.32
  return()=>{scene.environment=null;result.dispose();pmrem.dispose();env.dispose()}
 },[gl,scene])
 return <><ambientLight ref={ambient} color="#b8c1d2"/><hemisphereLight ref={hemi} args={['#aebbd2','#524a36',.75]}/><directionalLight ref={sun} position={[-35,35,-24]} color="#ffd1a0" intensity={2.4} castShadow shadow-mapSize={[2048,2048]} shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={45} shadow-camera-bottom={-35} shadow-camera-far={130} shadow-bias={-.0003}/><directionalLight position={[20,30,20]} intensity={.25} color="#829ec9"/></>
}
function AmbientOcclusion(){
 const {gl,scene,camera,size}=useThree();const composer=useRef<EffectComposer|null>(null)
 useEffect(()=>{const c=new EffectComposer(gl);const render=new RenderPass(scene,camera);c.addPass(render);const ao=new SSAOPass(scene,camera,size.width,size.height,16);ao.kernelRadius=.65;ao.minDistance=.001;ao.maxDistance=.08;c.addPass(ao);const output=new OutputPass();c.addPass(output);composer.current=c;return()=>{ao.dispose();output.dispose();c.dispose();composer.current=null}},[gl,scene,camera])
 useEffect(()=>composer.current?.setSize(size.width,size.height),[size])
 useFrame(()=>composer.current?.render(),1)
 return null
}
function Sky({progress}:{progress:React.RefObject<number>}){
 const uniforms=useMemo(()=>({top:{value:new THREE.Color('#172438')},middle:{value:new THREE.Color('#6f737d')},bottom:{value:new THREE.Color('#b39074')}}),[])
 useFrame(()=>{const plan=smooth(.24,.31,progress.current)*(1-smooth(.44,.49,progress.current));uniforms.middle.value.set('#6f737d').multiplyScalar(1-plan*.96);uniforms.bottom.value.set('#b39074').multiplyScalar(1-plan*.97)})
 return <mesh scale={600}><sphereGeometry args={[1,32,24]}/><shaderMaterial side={THREE.BackSide} depthWrite={false} uniforms={uniforms} vertexShader={'varying vec3 vWorld; void main(){vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'} fragmentShader={'varying vec3 vWorld;uniform vec3 top;uniform vec3 middle;uniform vec3 bottom;void main(){float h=normalize(vWorld).y;vec3 c=mix(bottom,middle,smoothstep(-.05,.14,h));c=mix(c,top,smoothstep(.1,.65,h));gl_FragColor=vec4(c,1.);}'}/></mesh>
}
function City({progress}:{progress:React.RefObject<number>}){
 const group=useRef<THREE.Group>(null)
 useFrame(()=>{if(group.current)group.current.visible=progress.current<.26||progress.current>.48})
 const items=useMemo(()=>Array.from({length:70},(_,i)=>{const a=i*2.399;const r=160+(i%5)*23;return {x:Math.cos(a)*r,z:Math.sin(a)*r,h:3+(i*7%10),w:4+(i%5)}}),[])
 return <group ref={group}>{items.map((v,i)=><mesh key={i} position={[v.x,v.h/2-2,v.z]}><boxGeometry args={[v.w,v.h,v.w]}/><meshStandardMaterial color={i%2?'#45505b':'#58606a'} roughness={1}/></mesh>)}</group>
}
function Level({index,selected,progress}:{index:number;selected:number;progress:React.RefObject<number>}){
 const {scene}=useGLTF('/models/level.glb')
 const clone=useMemo(()=>prepare(scene,true),[scene])
 const group=useRef<THREE.Group>(null)
 const materials=useMemo(()=>{const list:{m:THREE.MeshStandardMaterial;c:THREE.Color;e:number}[]=[];clone.traverse(o=>{if(o instanceof THREE.Mesh){const m=o.material as THREE.MeshStandardMaterial;list.push({m,c:m.color.clone(),e:m.emissiveIntensity})}});return list},[clone])
 useFrame((_,delta)=>{
  const p=progress.current,explode=smooth(.17,.27,p), enter=smooth(.38,.475,p)
  if(!group.current)return
  group.current.position.y=3.3+index*(3.3+explode*1.1)
  group.current.position.x=60*smooth(.27,.34,p)
  // A selected section opens into the furnished apartment, all other levels recede.
  group.current.visible=p<WALK_START && !(index===selected&&p>.28)
  const dim=p>.20&&index!==selected?.15:1
  for(const {m,c,e} of materials){m.color.lerp(c.clone().multiplyScalar(dim),Math.min(1,delta*5));m.emissiveIntensity=e*(1-enter)}
 })
 useEffect(()=>()=>materials.forEach(v=>v.m.dispose()),[materials])
 return <group ref={group}><primitive object={clone}/></group>
}
function Apartment({progress,selected}:{progress:React.RefObject<number>;selected:number}){
 const {scene}=useGLTF('/models/apartment3.glb')
 const clone=useMemo(()=>prepare(scene),[scene]);const group=useRef<THREE.Group>(null);const ceiling=useRef<THREE.Mesh>(null)
 useFrame(()=>{if(group.current){group.current.position.y=3.3+selected*4.4;group.current.visible=progress.current>.265}if(ceiling.current)ceiling.current.visible=progress.current>.477})
 return <group ref={group}>
  <primitive object={clone}/>
  <mesh ref={ceiling} position={[0,3.18,0]} receiveShadow castShadow><boxGeometry args={[18,.1,14]}/><meshStandardMaterial color="#c8bdab" roughness={.9}/></mesh>
  {[[-5,2.6,-3],[-5,2.6,.5],[-7,2.3,4],[5,2.6,-4],[5,2.6,0],[5,2.6,4],[0,2.7,-5]].map((p,i)=><pointLight key={i} position={p as [number,number,number]} color="#ffe1b4" intensity={i===0?15:9} distance={8} decay={2}/>)}
 </group>
}
function CameraRig({progress,selected,reduced}:Pick<Props,'progress'|'selected'|'reduced'>){
 const {camera,size}=useThree();const target=useRef(new THREE.Vector3(7,13,0));const pos=new THREE.Vector3(),look=new THREE.Vector3();const current=useRef(progress.current)
 useFrame((_,delta)=>{
  current.current=reduced?progress.current:THREE.MathUtils.damp(current.current,progress.current,4.5,delta)
  const p=current.current,y=3.3+selected*4.4,mobile=size.width<700
  const heroPos=new THREE.Vector3(mobile?40:36,mobile?27:23,mobile?-64:-49)
  const heroLook=new THREE.Vector3(mobile?0:8,14,0)
  const planPos=new THREE.Vector3(mobile?28:23,y+(mobile?31:27),mobile?-36:-24),planLook=new THREE.Vector3(mobile?0:4,y+(mobile?-8:1),0)
  const entry=new THREE.Vector3(0,y+1.65,-10)
  if(p<.25){const t=smooth(0,.25,p);pos.copy(heroPos).lerp(new THREE.Vector3(32,27,-43),t);look.copy(heroLook).lerp(new THREE.Vector3(6,18,0),t)}
  else if(p<.38){const t=smooth(.25,.34,p);pos.set(32,27,-43).lerp(planPos,t);look.set(6,18,0).lerp(planLook,t)}
  else if(p<WALK_START){const t=smooth(.38,WALK_START,p);pos.copy(planPos).lerp(entry,t);look.copy(planLook).lerp(new THREE.Vector3(0,y+1.65,-4),t)}
  else {const t=walkT(p);pos.copy(route.getPoint(t));pos.y+=y;look.copy(lookAtRoute(t));look.y+=y}
  const damping=reduced?1:1-Math.exp(-delta*4.5)
  if(p>=WALK_START)camera.position.copy(pos);else camera.position.lerp(pos,damping)
  target.current.lerp(look,damping*.65);camera.lookAt(target.current)
  const desired=p<WALK_START?(mobile?54:43):62
  if(camera instanceof THREE.PerspectiveCamera){camera.fov=THREE.MathUtils.lerp(camera.fov,desired,damping);camera.updateProjectionMatrix()}
 })
 return null
}
function World({progress,selected,onReady,reduced}:Props){
 const {scene}=useGLTF('/models/landscape.glb');const ground=useMemo(()=>prepare(scene),[scene]);const landscape=useRef<THREE.Group>(null)
 const [loadInterior,setLoadInterior]=__useInterior(progress)
 useEffect(()=>onReady(),[onReady])
 useFrame(()=>{if(landscape.current)landscape.current.visible=progress.current<.27; if(progress.current>.12&&!loadInterior)setLoadInterior(true)})
 return <>
 <Sky progress={progress}/><fog attach="fog" args={['#394650',65,210]}/><Lighting progress={progress}/><City progress={progress}/>
 <mesh rotation={[-Math.PI/2,0,0]} position={[0,-1.18,0]} receiveShadow><planeGeometry args={[1000,1000]}/><meshStandardMaterial color="#282c27" roughness={.95}/></mesh>
 <group ref={landscape}><primitive object={ground}/></group>
 {Array.from({length:9},(_,i)=><Level key={i} index={i} selected={selected} progress={progress}/>)}
 {loadInterior&&<Suspense fallback={null}><Apartment progress={progress} selected={selected}/></Suspense>}
 <CameraRig progress={progress} selected={selected} reduced={reduced}/>
 <AmbientOcclusion/>
 </>
}
import { useState } from 'react'
function __useInterior(_progress:React.RefObject<number>){return useState(false)}
function Loader({onLoad}:{onLoad:(p:number)=>void}){useEffect(()=>{const id=window.setInterval(()=>onLoad(useProgress.getState().progress),100);return()=>clearInterval(id)},[onLoad]);return null}
export default function Scene(props:Props){
 return <Canvas shadows dpr={[1,1.5]} camera={{position:[36,23,-49],fov:43,near:.1,far:700}} gl={{antialias:true,alpha:false,powerPreference:'high-performance'}} onCreated={({gl})=>{gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.15}} fallback={<div className="webgl-message">This architectural experience requires WebGL. Please enable hardware acceleration or use a WebGL-capable browser.</div>}>
 <Suspense fallback={null}><World {...props}/></Suspense><Loader onLoad={props.onLoad}/>
 </Canvas>
}
