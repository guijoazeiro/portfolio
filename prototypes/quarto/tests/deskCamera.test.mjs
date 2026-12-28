import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { deskNavigation, deskPicker, frameDesk, frameMonitor } from '../src/deskCamera.js'

const neutral={yaw:0,pitch:0,zoom:1}
const display=new T.Vector3(-1.416,1.625,-2.839)
function orbitView(){
  const target=new T.Vector3(.4,1.32,-.18)
  const camera=new T.OrthographicCamera(-5.6,5.6,3.4,-2.9,.1,70)
  camera.zoom=1.48
  camera.position.set(8,4,13).add(target)
  camera.lookAt(target)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  return {camera,target}
}

test('flight starts at the panned and zoomed room view and clears the chair',()=>{
  const {camera,target}=orbitView()
  const lens=new T.PerspectiveCamera()
  const roomView=camera.matrixWorld.clone()
  frameDesk(lens,camera,target,display,0,neutral)
  const before=display.clone().project(camera)
  const start=display.clone().project(lens)
  assert.ok(Math.hypot(before.x-start.x,before.y-start.y)<.001)
  for(let step=0;step<=50;step++){
    frameDesk(lens,camera,target,display,step/50,neutral)
    assert.ok(lens.position.y>1.62)
    const p=display.clone().project(lens)
    assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<1)
  }
  assert.deepEqual(camera.matrixWorld,roomView)
  assert.ok(lens.position.z<-.9)
  // The top corners of the outer screens are closest to the viewer.
  for(const sign of [-1,1]){
    const corner=display.clone().add(new T.Vector3(sign*1.434,.28,.24)).project(lens)
    assert.ok(Math.abs(corner.x)<1&&Math.abs(corner.y)<1)
  }
})

test('a narrow viewport can turn toward the terminal without rolling the horizon',()=>{
  const {camera,target}=orbitView()
  const lens=new T.PerspectiveCamera()
  camera.left=-1.45
  camera.right=1.45
  frameDesk(lens,camera,target,display,1,{...neutral,yaw:-.55})
  const terminal=display.clone().add(new T.Vector3(.96,0,.12)).project(lens)
  assert.ok(Math.abs(terminal.x)<.1)
  assert.ok(Math.abs(new T.Vector3(1,0,0).applyQuaternion(lens.quaternion).y)<1e-6)
})

test('a chair blocks the desk hit, while a transparent light effect does not',()=>{
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-2,2,2,-2,.1,10)
  camera.position.z=5
  camera.updateMatrixWorld()
  const panel=new T.Mesh(new T.BoxGeometry(3,1,.1),new T.MeshStandardMaterial())
  panel.userData.pick='desk'
  const chair=new T.Mesh(new T.BoxGeometry(.8,1,.1),new T.MeshStandardMaterial())
  chair.position.z=1
  const effect=new T.Mesh(new T.PlaneGeometry(4,4),new T.MeshBasicMaterial({transparent:true}))
  effect.position.z=2
  scene.add(panel,chair,effect)
  const pick=deskPicker(scene)
  assert.equal(pick(camera,new T.Vector2(0,0)),false)
  assert.equal(pick(camera,new T.Vector2(.5,0)),true)
  assert.equal(pick(camera,new T.Vector2(.9,0)),false)
})

function displayGroup(side){
  const monitor=new T.Group()
  monitor.name='Monitor '+(side+2)
  monitor.position.set(.96*side,0,.12*Math.abs(side))
  monitor.rotation.y=-.24*side
  const lcd=new T.Mesh(new T.PlaneGeometry(),new T.MeshStandardMaterial())
  lcd.name='LCD'
  lcd.scale.set(.936,.5265,1)
  lcd.rotation.x=-.045
  monitor.add(lcd)
  return monitor
}

for(const [side,name] of ['left','central','right'].entries())test(name+' overlay follows the LCD edges after zoom, turn and resize',()=>{
  const screen=displayGroup(side-1)
  const lcd=screen.getObjectByName('LCD')
  for(const [w,h] of [[1366,768],[390,844],[844,390]]){
    const lens=new T.PerspectiveCamera(60,w/h)
    lens.rotation.y=.43
    lens.zoom=1.75
    const width=frameMonitor(lens,lcd,{clientWidth:w,clientHeight:h},1)
    assert.ok(width<w&&width*9/16<h)
    for(const x of [-1,1])for(const y of [-1,1]){
      const p=lcd.localToWorld(new T.Vector3(x/2,y/2,0)).project(lens)
      assert.ok(Math.abs(p.x*w-x*width)<.001)
      assert.ok(Math.abs(p.y*h-y*width*9/16)<.001)
    }
  }
})

function setupNavigation(t){
  globalThis.window=new EventTarget()
  t.after(()=>{delete globalThis.window})
  const attributes=new Set()
  const canvas=Object.assign(new EventTarget(),{
    focus(){},setPointerCapture(){},clientWidth:800,clientHeight:450,
    parentElement:{
      toggleAttribute(key,value){if(value)attributes.add(key);else attributes.delete(key)},
      style:{setProperty(){}}
    },
    getBoundingClientRect:()=>({width:800,height:450,top:0,left:0})
  })
  const scene=new T.Scene(),desk=new T.Group(),monitor=new T.Group()
  const panel=new T.Mesh(new T.PlaneGeometry(),new T.MeshStandardMaterial())
  panel.scale.set(.936,.5265,1)
  panel.name='LCD'
  panel.userData.pick='desk'
  monitor.name='Monitor 2'
  monitor.add(panel)
  const right=displayGroup(1),left=displayGroup(-1)
  desk.add(left,monitor,right)
  scene.add(desk)
  const camera=new T.OrthographicCamera(-2,2,1.125,-1.125,.1,10)
  camera.position.z=5
  camera.updateMatrixWorld()
  const controls={target:new T.Vector3(),enabled:true}
  const reducedMotion={matches:false}
  const states=[],screens=[]
  const nav=deskNavigation({scene,desk,canvas,camera,controls,reducedMotion,invalidate(){},
    onChange:v=>states.push(v),onMonitorChange:name=>screens.push(name)})
  t.after(()=>nav.dispose())
  function pointer(type,clientX){
    canvas.dispatchEvent(Object.assign(new Event(type),{button:0,isPrimary:true,pointerId:1,clientX,clientY:225}))
  }
  const escape=()=>window.dispatchEvent(Object.assign(new Event('keydown'),{key:'Escape'}))
  return {nav,pointer,camera,controls,reducedMotion,screens,states,left,right,escape,attributes}
}

for(const target of ['portfolio','skills'])test('terminal pans directly to '+target+' and Escape restores the desk',t=>{
  const {nav,reducedMotion,left,escape,screens,attributes}=setupNavigation(t)
  reducedMotion.matches=true
  nav.visit(true)
  const desk=nav.update(performance.now()).matrixWorld.clone()
  nav.visitMonitor('terminal')
  const start=nav.update(performance.now()).position.clone()
  reducedMotion.matches=false
  nav.visitMonitor(target)
  const now=performance.now()
  const halfway=nav.update(now+400)
  const end=target==='skills'?left.position:new T.Vector3()
  assert.ok(halfway.position.x<start.x&&halfway.position.x>end.x)
  assert.ok(halfway.position.z>start.z)
  assert.equal(attributes.has('data-monitor-ready'),false)
  assert.deepEqual(screens,['terminal',target])
  const projected=end.clone().project(nav.update(now+1100))
  assert.ok(Math.hypot(projected.x,projected.y)<.001)
  assert.ok(attributes.has('data-monitor-ready'))
  escape()
  assert.deepEqual(nav.update(performance.now()+700).matrixWorld,desk)
})

test('interrupting a transfer leaves the desk usable and reduced motion skips a second pan',t=>{
  const {nav,reducedMotion,escape,attributes}=setupNavigation(t)
  reducedMotion.matches=true
  nav.visit(true)
  const desk=nav.update(performance.now()).matrixWorld.clone()
  nav.visitMonitor('terminal')
  nav.update(performance.now())
  reducedMotion.matches=false
  nav.visitMonitor('skills')
  nav.update(performance.now()+380)
  escape()
  assert.deepEqual(nav.update(performance.now()+700).matrixWorld,desk)
  assert.equal(attributes.has('data-monitor-ready'),false)
  reducedMotion.matches=true
  nav.visitMonitor('terminal')
  nav.update(performance.now())
  nav.visitMonitor('portfolio')
  const center=new T.Vector3().project(nav.update(performance.now()))
  assert.ok(attributes.has('data-monitor-ready'))
  assert.ok(Math.hypot(center.x,center.y)<.001)
})

test('drag does not open the desk, Escape reverses a partial flight and reduced motion skips it',t=>{
  const {nav,pointer,camera,controls,reducedMotion,screens,states,left,right,escape}=setupNavigation(t)
  pointer('pointerdown',400)
  pointer('pointermove',430)
  pointer('pointerup',400)
  assert.equal(nav.active(),false)
  pointer('pointerdown',400)
  pointer('pointerup',400)
  assert.equal(controls.enabled,false)
  assert.ok(nav.update(performance.now()+440).isPerspectiveCamera)
  window.dispatchEvent(Object.assign(new Event('keydown'),{key:'Escape'}))
  assert.equal(nav.update(performance.now()+750),camera)
  assert.equal(controls.enabled,true)
  reducedMotion.matches=true
  nav.key({key:'Enter'})
  const lens=nav.update(performance.now())
  assert.ok(lens.isPerspectiveCamera)
  const x=400*(1+right.position.clone().project(lens).x)
  pointer('pointerdown',x)
  pointer('pointermove',x+30)
  pointer('pointerup',x)
  assert.deepEqual(screens,[])
  nav.reset()
  nav.update(performance.now())
  pointer('pointerdown',x)
  pointer('pointerup',x)
  assert.deepEqual(screens,['terminal'])
  const pose=lens.matrixWorld.clone()
  nav.update(performance.now())
  assert.notDeepEqual(lens.matrixWorld,pose)
  escape()
  assert.deepEqual(screens,['terminal',null])
  assert.deepEqual(nav.update(performance.now()).matrixWorld,pose)
  assert.equal(controls.enabled,false)
  const leftX=400*(1+left.position.clone().project(lens).x)
  pointer('pointerdown',leftX)
  pointer('pointerup',leftX)
  assert.equal(screens.at(-1),'skills')
  const leftView=nav.update(performance.now())
  const projected=left.position.clone().project(leftView)
  assert.ok(Math.hypot(projected.x,projected.y)<.001)
  escape()
  assert.deepEqual(nav.update(performance.now()).matrixWorld,pose)
  assert.equal(nav.key({key:'s',ctrlKey:true}),false)
  assert.equal(nav.key({key:'S'}),true)
  assert.equal(screens.at(-1),'skills')
  escape()
  nav.update(performance.now())
  pointer('pointerdown',400)
  pointer('pointerup',400)
  assert.equal(screens.at(-1),'portfolio')
  const middle=nav.update(performance.now())
  assert.ok(new T.Vector3().project(middle).length()<1)
  escape()
  assert.deepEqual(nav.update(performance.now()).matrixWorld,pose)
  assert.equal(nav.key({key:'p'}),true)
  nav.update(performance.now())
  assert.equal(screens.at(-1),'portfolio')
  escape()
  nav.key({key:'Enter'})
  nav.update(performance.now())
  escape()
  escape()
  assert.deepEqual(screens,['terminal',null,'skills',null,'skills',null,'portfolio',null,'portfolio',null,'terminal',null])
  assert.equal(nav.update(performance.now()),camera)
  assert.deepEqual(states,[true,false,true,false])
})
