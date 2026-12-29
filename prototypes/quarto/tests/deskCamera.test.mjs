import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { roomNavigation, roomPicker, frameDesk, frameRecords, frameMonitor } from '../src/deskCamera.js'
import { mountArm, parkDuration, recordSurface } from '../src/turntableMotion.js'
import { mountSleeve } from '../src/records.js'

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
  const pick=roomPicker(scene)
  assert.equal(pick(camera,new T.Vector2(0,0)),null)
  assert.equal(pick(camera,new T.Vector2(.5,0)),'desk')
  assert.equal(pick(camera,new T.Vector2(.9,0)),null)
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
  const hifi=new T.Group()
  hifi.position.set(0,-2.30,-1)
  const spindle=new T.Group()
  spindle.position.set(-.128,1.4304,.035)
  hifi.add(spindle)
  const rotor=new T.Group(),pivot=new T.Group()
  rotor.name='Prato giratório'
  pivot.position.set(.365,1.342,-.152)
  const arm=mountArm(pivot)
  const shadow=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({transparent:true}))
  shadow.name='Sombra da agulha'
  hifi.add(pivot,rotor,shadow)
  const needle=()=>spindle.worldToLocal(arm.localToWorld(new T.Vector3(-.299,recordSurface-.172,.367)))
  const ledge=new T.Group()
  ledge.position.set(0,1.941,-.346)
  hifi.add(ledge)
  const covers=[-1,0,1].map(side=>{
    const disc=new T.Group()
    disc.name='Vinil'
    disc.userData.album=['racionais','jay-z','westside-gunn'][side+1]
    disc.visible=false
    spindle.add(disc)
    const sleeve=mountSleeve(ledge,.781*side)
    sleeve.userData.opening=side>0?-1:1
    const face=new T.Mesh(new T.PlaneGeometry(.7,.7),new T.MeshStandardMaterial())
    face.name='Arte do álbum'
    face.userData.pick='records'
    face.position.set(0,.352,.017)
    sleeve.add(face)
    return sleeve
  })
  const cabinet=new T.Mesh(new T.BoxGeometry(2.50,1,.8),new T.MeshStandardMaterial())
  cabinet.userData.pick='records'
  cabinet.position.y=1.25
  hifi.add(cabinet)
  scene.add(desk,hifi)
  const camera=new T.OrthographicCamera(-2,2,1.125,-1.125,.1,10)
  camera.position.z=5
  camera.updateMatrixWorld()
  const controls={target:new T.Vector3(),enabled:true}
  const reducedMotion={matches:false}
  const states=[],screens=[],albums=[],contacts=[]
  const nav=roomNavigation({scene,desk,hifi,canvas,camera,controls,reducedMotion,invalidate(){},
    onContact:id=>contacts.push(id),
    onChange:v=>states.push(v),onMonitorChange:name=>screens.push(name),onAlbumChange:i=>albums.push(i)})
  t.after(()=>nav.dispose())
  function pointer(type,clientX,clientY=225,pointerType='mouse'){
    canvas.dispatchEvent(Object.assign(new Event(type),{button:0,isPrimary:true,pointerId:1,clientX,clientY,pointerType}))
  }
  const escape=()=>window.dispatchEvent(Object.assign(new Event('keydown'),{key:'Escape'}))
  return {nav,pointer,camera,controls,reducedMotion,screens,states,left,right,escape,attributes,albums,covers,
    discs:spindle.children,rotor,needle,contacts}
}

for(const target of ['portfolio','skills'])test('terminal pans directly to '+target+' and Escape restores the desk',t=>{
  const {nav,reducedMotion,left,escape,screens,attributes}=setupNavigation(t)
  reducedMotion.matches=true
  nav.visit('desk')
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
  nav.visit('desk')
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
  assert.deepEqual(states,['desk',null,'desk',null])
})

test('record camera starts at the orbit view and frames the raised covers and turntable after resize',()=>{
  const {camera,target}=orbitView()
  const lens=new T.PerspectiveCamera()
  const origin=new T.Vector3(2.342,0,-2.718)
  const center=origin.clone().add(new T.Vector3(0,2.29,-.34))
  frameRecords(lens,camera,target,origin,0,720)
  const before=center.clone().project(camera),start=center.clone().project(lens)
  assert.ok(Math.hypot(before.x-start.x,before.y-start.y)<.001)
  for(const [w,h] of [[1280,720],[390,844],[844,390],[568,320],[749,701]]){
    camera.right=(camera.top-camera.bottom)*w/(2*h)
    camera.left=-camera.right
    frameRecords(lens,camera,target,origin,1,h)
    for(const side of [-1,1]){
      for(const [x,y,z] of [[1.135,2.77,0],[1.135,1.946,-.31],[.64,1.17,.33]]){
        const point=origin.clone().add(new T.Vector3(side*x,y,z)).project(lens)
        assert.ok(Math.abs(point.x)<1&&Math.abs(point.y)<1)
        assert.ok((1-point.y)*h/2>(h<=480?56:66))
      }
    }
  }
})

test('cabinet opens the shelf, hover previews a sleeve, click or tap selects it across visits',t=>{
  const {nav,pointer,camera,controls,reducedMotion,screens,states,escape,attributes,albums,covers}=setupNavigation(t)
  const positions=covers.map(c=>c.position.clone())
  pointer('pointerdown',400,393)
  pointer('pointermove',425,393)
  pointer('pointerup',425,393)
  assert.equal(nav.active(),false)
  pointer('pointermove',400,393)
  assert.ok(attributes.has('data-over-records'))
  pointer('pointerdown',400,393)
  pointer('pointerup',400,393)
  assert.deepEqual(states,['records'])
  const now=performance.now()
  nav.update(now+380)
  assert.equal(attributes.has('data-records-ready'),false)
  const lens=nav.update(now+1200)
  assert.ok(attributes.has('data-records-ready'))
  const points=covers.map(c=>{
    const p=c.children[0].getWorldPosition(new T.Vector3()).project(lens)
    return [400*(1+p.x),225*(1-p.y)]
  })
  pointer('pointermove',...points[0])
  nav.update(now+1220)
  nav.update(now+1500)
  const peek=covers[0].position.z
  assert.ok(peek>positions[0].z)
  assert.deepEqual(albums,[])
  pointer('pointerdown',...points[0])
  pointer('pointerup',...points[0])
  pointer('pointerleave',100)
  nav.update(now+1550)
  nav.update(now+2200)
  assert.ok(covers[0].position.z>peek)
  assert.deepEqual(albums,[0])
  reducedMotion.matches=true
  for(const point of points.slice(1)){
    pointer('pointerdown',...point,'touch')
    pointer('pointerup',...point,'touch')
    nav.update(now+2300)
  }
  assert.deepEqual(albums,[0,1,2])
  assert.deepEqual(covers[0].position,positions[0])
  assert.ok(covers[2].position.y>positions[2].y)
  nav.key({key:'Enter'})
  assert.deepEqual(screens,[])
  escape()
  assert.equal(nav.update(now+2400),camera)
  assert.equal(controls.enabled,true)
  assert.deepEqual(covers.map(c=>c.position),positions)
  assert.equal(nav.key({key:'v',ctrlKey:true}),false)
  nav.key({key:'V'})
  nav.update(now+2500)
  assert.ok(covers[2].position.z>positions[2].z)
  nav.key({key:'ArrowRight'})
  nav.key({key:'ArrowLeft'})
  assert.deepEqual(albums,[0,1,2,0,2])
  escape()
  nav.update(now+2600)
  assert.deepEqual(states,['records',null,'records',null])
})

for(const index of [0,1,2])test('LP '+index+' leaves the open edge of its jacket and lowers onto the spindle',t=>{
  const {nav,reducedMotion,discs,covers}=setupNavigation(t)
  const now=performance.now()
  reducedMotion.matches=true
  nav.visit('records')
  nav.update(now)
  assert.ok(discs.every(d=>!d.visible))
  reducedMotion.matches=false
  for(let i=0;i<=index;i++)nav.stepAlbum(1)
  const disc=discs[index],sleeve=covers[index]
  const inside=()=>sleeve.worldToLocal(disc.getWorldPosition(new T.Vector3()))
  nav.update(now)
  nav.update(now+600)
  assert.deepEqual(discs.filter(d=>d.visible),[disc])
  const half=inside()
  assert.ok(half.x*sleeve.userData.opening>.32&&Math.abs(half.x)<.5)
  assert.ok(Math.abs(half.y-.352)<1e-6&&Math.abs(half.z)<1e-6)
  assert.equal(disc.rotation.x,sleeve.rotation.x)
  nav.update(now+950)
  assert.ok(Math.abs(inside().x)>.352+.312)
  // Sample the footprint as the record tips down in front of the shelf.
  for(let ms=960;ms<1940;ms+=10){
    nav.update(now+ms)
    const {x,y,z}=disc.position
    const bottom=y-.312*Math.cos(disc.rotation.x)
    if(bottom<.45)assert.ok(Math.abs(x-.128)+.312<.716,'clear both speakers')
    if(bottom<.52&&y>.42)assert.ok(z+.035+.312*Math.sin(disc.rotation.x)>-.25,'clear the ledge')
    if(bottom<.04)assert.ok(Math.hypot(x,z)<1e-6,'align before reaching the pin')
    assert.ok(bottom>=-1e-6)
  }
  nav.update(now+2000)
  assert.equal(disc.position.length(),0)
  assert.equal(disc.rotation.x,-Math.PI/2)
})

test('rapid selection returns the previous LP and only loads the last request, including on exit',t=>{
  const {nav,reducedMotion,discs,escape,camera}=setupNavigation(t)
  const now=performance.now()
  reducedMotion.matches=true
  nav.visit('records')
  nav.stepAlbum(1)
  nav.update(now)
  assert.equal(discs[0].position.length(),0)
  reducedMotion.matches=false
  nav.stepAlbum(1)
  nav.update(now+100)
  nav.update(now+100+parkDuration)
  assert.equal(discs[0].position.length(),0)
  const exchange=now+parkDuration
  nav.update(exchange+680)
  assert.ok(discs[0].position.y>.8)
  nav.stepAlbum(1)
  nav.update(exchange+960)
  assert.deepEqual(discs.map(d=>d.visible),[true,false,false])
  nav.update(exchange+1300)
  assert.ok(discs.every(d=>!d.visible))
  nav.update(exchange+2150)
  assert.ok(discs[2].visible&&discs[2].position.y>.8)
  nav.stepAlbum(-1)
  nav.update(exchange+2200)
  assert.ok(discs[2].visible&&!discs[1].visible)
  // Escape starts the camera retreat on the same clock as the simulated frames.
  t.mock.method(performance,'now',()=>exchange+2200)
  escape()
  // The selected record lands before the camera gets back to the room.
  assert.notEqual(nav.update(exchange+3100),camera)
  assert.deepEqual(discs.map(d=>d.visible),[false,true,false])
  assert.equal(discs[1].position.length(),0)
  assert.equal(nav.update(exchange+3500),camera)
  assert.deepEqual(discs.map(d=>d.visible),[false,true,false])
  assert.equal(discs[1].position.length(),0)
})

test('the platter starts after landing, then the needle clears the rim and settles on the lead-in',t=>{
  const {nav,reducedMotion,rotor,needle,discs,escape,contacts}=setupNavigation(t)
  const now=performance.now()
  const lp=discs[0]
  reducedMotion.matches=true
  nav.visit('records')
  nav.update(now)
  reducedMotion.matches=false
  nav.stepAlbum(1)
  nav.update(now)
  const parked=needle()
  nav.update(now+1900)
  assert.equal(rotor.rotation.y,0)
  assert.deepEqual(needle(),parked)
  nav.update(now+2370)
  assert.ok(needle().y>.06)
  assert.ok(rotor.rotation.y<0)
  assert.equal(rotor.rotation.y,lp.rotation.z)
  let lastY=Infinity
  for(let ms=3060;ms<=3650;ms+=10){
    nav.update(now+ms)
    if(ms<3620)assert.deepEqual(contacts,[])
    const {x,y,z}=needle()
    assert.ok(Math.hypot(x,z)<.31)
    assert.ok(y>=.003-1e-7&&y<=lastY+1e-7)
    lastY=y
  }
  assert.ok(Math.abs(needle().y-.003)<1e-7)
  assert.deepEqual(contacts,['racionais'])
  assert.ok(Math.abs(Math.hypot(needle().x,needle().z)-.30)<.001)
  const phase=lp.rotation.z
  nav.update(now+4100)
  assert.ok(Math.abs(Math.sin(lp.rotation.z-phase)+1)<1e-7)
  nav.update(now+5450)
  assert.ok(Math.abs(lp.rotation.z-phase)<1e-7)
  assert.equal(rotor.rotation.y,lp.rotation.z)
  escape()
  nav.update(now+6650)
  const roomPhase=lp.rotation.z
  nav.update(now+6800)
  assert.notEqual(lp.rotation.z,roomPhase)
  assert.deepEqual(contacts,['racionais'])
})

test('a change during descent raises and parks the arm before the LP leaves',t=>{
  const {nav,reducedMotion,needle,discs,rotor,contacts}=setupNavigation(t)
  const now=performance.now()
  reducedMotion.matches=true
  nav.visit('records')
  nav.update(now)
  const parked=needle()
  reducedMotion.matches=false
  nav.stepAlbum(1)
  nav.update(now)
  nav.update(now+3360)
  const low=needle().y
  nav.stepAlbum(1)
  nav.update(now+3490)
  assert.ok(needle().y>low)
  assert.equal(discs[0].position.length(),0)
  nav.update(now+4110)
  assert.equal(discs[0].position.length(),0)
  nav.update(now+4250)
  assert.deepEqual(needle(),parked)
  const stopped=rotor.rotation.y
  nav.update(now+4520)
  assert.equal(rotor.rotation.y,stopped)
  assert.ok(discs[0].position.y>.1)
  nav.update(now+9200)
  assert.deepEqual(contacts,['jay-z'])
  assert.ok(discs[1].visible&&!discs[0].visible)
  assert.ok(Math.abs(needle().y-.003)<1e-7)
  reducedMotion.matches=true
  nav.stepAlbum(1)
  nav.update(now+9300)
  nav.update(now+9500)
  assert.deepEqual(contacts,['jay-z',null,'westside-gunn'])
  assert.equal(discs[2].rotation.z,0)
  assert.equal(discs[2].position.length(),0)
})

test('lifting the needle silences the old LP and cueing finishes even at the desk',t=>{
  const {nav,reducedMotion,escape,contacts}=setupNavigation(t)
  const now=performance.now()
  reducedMotion.matches=true
  nav.visit('records')
  nav.stepAlbum(1)
  nav.update(now)
  assert.deepEqual(contacts,['racionais'])
  reducedMotion.matches=false
  nav.stepAlbum(1)
  nav.update(now+10)
  nav.update(now+40)
  assert.deepEqual(contacts,['racionais',null])
  nav.stepAlbum(1)
  t.mock.method(performance,'now',()=>now+40)
  escape()
  nav.update(now+1240)
  nav.visit('desk')
  nav.update(now+3600)
  assert.deepEqual(contacts,['racionais',null,'westside-gunn'])
})

for(const index of [0,1,2])test('stop parks the arm and slides LP '+index+' back inside its own sleeve',t=>{
  const {nav,albums,reducedMotion,discs,covers,needle,rotor,contacts}=setupNavigation(t)
  const now=performance.now()
  const parked=needle(),homes=covers.map(s=>s.position.clone())
  const disc=discs[index],sleeve=covers[index]
  reducedMotion.matches=true
  nav.visit('records')
  for(let i=0;i<=index;i++)nav.stepAlbum(1)
  nav.update(now)
  reducedMotion.matches=false
  nav.stopAlbum()
  nav.stopAlbum()
  assert.deepEqual(albums.slice(-2),[index,null])
  nav.update(now)
  nav.update(now+190)
  assert.deepEqual(contacts,[disc.userData.album,null])
  assert.ok(needle().y>.03)
  assert.equal(disc.position.length(),0)
  nav.update(now+parkDuration)
  assert.deepEqual(needle(),parked)
  const phase=rotor.rotation.y
  nav.update(now+parkDuration+780)
  assert.deepEqual(discs.filter(d=>d.visible),[disc])
  const p=sleeve.worldToLocal(disc.getWorldPosition(new T.Vector3()))
  assert.ok(p.x*sleeve.userData.opening>.32&&Math.abs(p.x)<.5)
  assert.ok(Math.abs(p.y-.352)<1e-6&&Math.abs(p.z)<1e-6)
  nav.update(now+2700)
  assert.equal(rotor.rotation.y,phase)
  assert.ok(discs.every(d=>!d.visible))
  assert.deepEqual(covers.map(c=>c.position),homes)
})

test('stop cancels a queued exchange and a partial load, and a new selection can interrupt the return',t=>{
  const {nav,discs,reducedMotion,contacts}=setupNavigation(t)
  const now=performance.now()
  reducedMotion.matches=true
  nav.visit('records')
  nav.stepAlbum(1)
  nav.update(now)
  reducedMotion.matches=false
  nav.stepAlbum(1)
  nav.update(now)
  nav.update(now+400)
  nav.stopAlbum()
  nav.update(now+400)
  nav.update(now+4500)
  assert.ok(discs.every(d=>!d.visible))
  assert.deepEqual(contacts,['racionais',null])
  nav.stepAlbum(-1)
  nav.update(now+4500)
  nav.update(now+5450)
  assert.ok(discs[2].visible)
  nav.stopAlbum()
  nav.update(now+5450)
  nav.update(now+5700)
  assert.ok(discs[2].visible)
  nav.stepAlbum(1)
  nav.update(now+9900)
  assert.deepEqual(discs.map(d=>d.visible),[true,false,false])
  assert.deepEqual(contacts,['racionais',null,'racionais'])
  reducedMotion.matches=true
  nav.stopAlbum()
  nav.update(now+9910)
  assert.ok(discs.every(d=>!d.visible))
  assert.equal(contacts.at(-1),null)
})

test('stopping at the desk finishes the return even after the deck has been off camera',t=>{
  const {nav,discs,reducedMotion,contacts,covers,escape,states}=setupNavigation(t)
  const now=performance.now()
  const home=covers[0].position.clone()
  reducedMotion.matches=true
  nav.visit('records')
  nav.stepAlbum(1)
  nav.update(now)
  escape()
  nav.update(now)
  reducedMotion.matches=false
  nav.update(now+20)
  nav.visit('desk')
  nav.update(now+1300)
  nav.stopAlbum()
  nav.update(now+60000)
  nav.update(now+60300)
  assert.ok(discs[0].visible)
  assert.deepEqual(contacts,['racionais',null])
  nav.update(now+61700)
  assert.ok(covers[0].position.z>home.z)
  nav.update(now+62200)
  nav.update(now+63000)
  assert.deepEqual(covers[0].position,home)
  assert.ok(discs.every(d=>!d.visible))
  assert.equal(states.at(-1),'desk')
})
