import * as T from 'three'
import {albumShelf} from './albumShelf.js'
import {interiorLayer} from './walls.js'

const {lerp,clamp,smoothstep,radToDeg}=T.MathUtils
const upAxis=new T.Vector3(0,1,0)
const seatDistance=1.74
const halfHeight=aspect=>clamp(1.97/aspect,.84,1.8)
const tapRadius=event=>event.pointerType==='touch'?9:5

const aspectOf=orbit=>(orbit.right-orbit.left)/(orbit.top-orbit.bottom)

export function frameDesk(camera,orbit,target,screen,progress,look){
  const seat=screen.clone().add(new T.Vector3(0,-.148,0))
  // In portrait, let the visitor turn to the other two monitors.
  frameApproach(camera,orbit,target,progress,seat,halfHeight(aspectOf(orbit)),seatDistance,.255,look)
}

export function frameRecords(camera,orbit,target,origin,progress,viewportHeight){
  const center=origin.clone().add(new T.Vector3(0,1.86,-.14))
  // Reserve space for the raised sleeve above the platter and below the controls.
  const inset=viewportHeight<=480?62:72
  const height=Math.max(1.45/aspectOf(orbit),1.24,.96/Math.max(.55,1-2*inset/viewportHeight))
  frameApproach(camera,orbit,target,progress,center,height,3.05,.285)
}

// The orbit camera stays parked. A long lens starts at its framing
// (including off-centre projections), then opens up as we enter the room.
function frameApproach(camera,orbit,target,progress,seat,finish,distance,pitch,look){
  const t=T.MathUtils.smootherstep(progress,0,1)
  const half=(orbit.top-orbit.bottom)/(2*orbit.zoom)
  const center=new T.Vector3(0,(orbit.top+orbit.bottom)/2,0)
    .applyQuaternion(orbit.quaternion).add(target)
  const aim=center.lerp(seat,t)
  const straight=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-pitch)
  camera.quaternion.slerpQuaternions(orbit.quaternion,straight,t)
  const height=half*Math.pow(finish/half,t)
  const radius=distance/(.0003+.9997*t*t)
  camera.position.set(0,0,radius).applyQuaternion(camera.quaternion).add(aim)
  camera.position.y+=.46*Math.sin(t*Math.PI)
  camera.lookAt(aim)
  camera.zoom=1
  if(look){
    const turn=smoothstep(t,.55,1)
    camera.rotateOnWorldAxis(upAxis,look.yaw*turn)
    camera.rotateX(look.pitch*turn)
    camera.zoom=lerp(1,look.zoom,turn)
  }
  camera.aspect=aspectOf(orbit)
  camera.fov=2*radToDeg(Math.atan(height/camera.position.distanceTo(aim)))
  camera.near=Math.max(.08,radius-12)
  camera.far=radius+18
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}

// Check the nearest solid surface, not a rectangle around the whole setup.
// The floor shadows, bulb halos and sunbeams must never intercept a click.
export function roomPicker(scene){
  scene.updateMatrixWorld(true)
  const candidates=[],area=new T.Box3(),raycaster=new T.Raycaster()
  scene.traverseVisible(obj=>{
    if(!obj.isMesh||!obj.material.colorWrite)return
    if(obj.material.transparent&&(!obj.material.isMeshStandardMaterial||obj.material.opacity<.8))return
    const box=new T.Box3().setFromObject(obj)
    if(obj.userData.pick)area.union(box)
    candidates.push({obj,box})
  })
  return (camera,point)=>{
    raycaster.setFromCamera(point,camera)
    if(!raycaster.ray.intersectsBox(area))return null
    const hits=[]
    for(const {obj,box} of candidates){
      if(raycaster.ray.intersectsBox(box))raycaster.intersectObject(obj,false,hits)
    }
    return hits[0]?.object.userData.pick??null
  }
}

// Align the perspective camera with the actual glass, including its tilt.
// The interactive view can then use the same physical rectangle as the LCD.
export function frameMonitor(lens,lcd,canvas,progress,pan=null){
  const t=T.MathUtils.smootherstep(progress,0,1)
  const pose=lcd.getWorldQuaternion(new T.Quaternion())
  const center=lcd.getWorldPosition(new T.Vector3())
  const size=lcd.getWorldScale(new T.Vector3())
  const distance=.86
  let retreat=0
  if(pan){
    // Move along the row, easing back far enough to see the adjoining bezels.
    // Keep the focal length fixed and follow the actual tilt of both panels.
    const u=T.MathUtils.smootherstep(pan.progress,0,1)
    const start=pan.from.getWorldPosition(new T.Vector3())
    retreat=.3*start.distanceTo(center)*Math.sin(Math.PI*u)
    center.lerp(start,1-u)
    pose.slerp(pan.from.getWorldQuaternion(new T.Quaternion()),1-u)
  }
  const height=canvas.clientHeight
  const margin=height<=480?120:158
  const width=Math.min(canvas.clientWidth*.93,Math.max(height*.54,height-margin)*size.x/size.y)
  const position=new T.Vector3(0,0,distance+retreat).applyQuaternion(pose).add(center)
  const start=Math.tan(T.MathUtils.degToRad(lens.fov/2))/lens.zoom
  const end=size.x*height/(2*distance*width)
  lens.position.lerp(position,t)
  lens.quaternion.slerp(pose,t)
  lens.zoom=1
  lens.fov=2*radToDeg(Math.atan(lerp(start,end,t)))
  lens.updateProjectionMatrix()
  lens.updateMatrixWorld()
  return width
}

export function roomNavigation({canvas,scene,desk,hifi,camera,controls,invalidate,reducedMotion,onChange,onMonitorChange,onAlbumChange,onContact}){
  const lens=new T.PerspectiveCamera()
  const monitor=desk.getObjectByName('Monitor 2').getObjectByName('LCD')
  const screens={
    skills:desk.getObjectByName('Monitor 1').getObjectByName('LCD'),
    portfolio:monitor,
    terminal:desk.getObjectByName('Monitor 3').getObjectByName('LCD')
  }
  const targets=Object.values(screens)
  const ray=new T.Raycaster()
  const screen=monitor.getWorldPosition(new T.Vector3())
  const anchor=screen.clone().add(new T.Vector3(0,.32,0))
  const displays=desk.getObjectsByProperty('name','LCD').map(obj=>obj.material)
  const hit=roomPicker(scene)
  const origin=hifi.getWorldPosition(new T.Vector3())
  const shelf=albumShelf(hifi,invalidate,reducedMotion,onAlbumChange,onContact)
  const playerBounds=new T.Sphere(origin.clone().add(new T.Vector3(-.128,1.43,.035)),.34)
  let playerVisible=true
  const recordsAnchor=origin.clone().add(new T.Vector3(0,2.74,-.34))
  const pointers=new Map()
  const look={yaw:0,pitch:0,zoom:1}
  const root=canvas.parentElement
  const events=new AbortController()
  let press=null,hover=null,glow=0,progress=0,area=null,leaving=false,last=0
  let selected=null,framing=null,closeup=0,pan=null
  const active=()=>area!==null
  const ready=()=>progress===1&&!leaving
  const seated=()=>area==='desk'&&ready()&&!selected&&!closeup
  function highlight(value){
    if(hover===value)return
    hover=value
    root.toggleAttribute('data-over-desk',value==='desk')
    root.toggleAttribute('data-over-records',value==='records')
    invalidate()
  }
  function placeLabel(){
    if(area==='desk')turn(0,0)
    const projection=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    playerVisible=new T.Frustum().setFromProjectionMatrix(projection).intersectsSphere(playerBounds)
    for(const [name,pos] of [['desk',anchor],['records',recordsAnchor]]){
      const p=pos.clone().project(camera)
      root.style.setProperty('--'+name+'-x',((p.x+1)*50)+'%')
      root.style.setProperty('--'+name+'-y',((1-p.y)*50)+'%')
      root.toggleAttribute('data-'+name+'-outside',Math.abs(p.x)>1||Math.abs(p.y)>1)
    }
    highlight(null)
  }
  function reset(){
    Object.assign(look,{yaw:0,pitch:0,zoom:1})
    invalidate()
  }
  function hoverAlbum(index){
    shelf.hover(index)
    root.toggleAttribute('data-over-album',index!==null)
  }
  function visit(destination){
    if(selected)return visitMonitor(null)
    if(leaving)return
    if(destination){
      if(active())return
      reset()
      area=destination
      if(area==='records')lens.layers.enable(interiorLayer)
      else lens.layers.disable(interiorLayer)
      onChange(area)
    }else{
      if(!active())return
      leaving=true
      root.toggleAttribute('data-records-ready',false)
    }
    hoverScreen(null)
    hoverAlbum(null)
    controls.enabled=false
    press=null
    pointers.clear()
    highlight(null)
    last=performance.now()
    canvas.focus({preventScroll:true})
    invalidate()
  }
  function hoverScreen(name){
    for(const id of Object.keys(screens))root.toggleAttribute('data-over-'+id,name===id)
  }
  function visitMonitor(name){
    if(area!=='desk'||leaving||selected===name)return
    const previous=screens[selected]
    if(previous&&name&&closeup===1&&!pan){
      pan={from:previous,progress:0,duration:name==='skills'?980:760}
      framing=name
    }
    selected=name
    press=null
    pointers.clear()
    hoverScreen(null)
    root.toggleAttribute('data-monitor-ready',false)
    last=performance.now()
    onMonitorChange(name,previous?.material.map,screens[name]?.material.map)
    if(!name)canvas.focus({preventScroll:true})
    invalidate()
  }
  function update(now){
    const elapsed=Math.max(0,now-last)
    last=now
    const goal=Number(active()&&!leaving)
    if(reducedMotion.matches){
      pan=null
      if(!selected)closeup=0
    }
    if(progress!==goal&&!closeup){
      progress=reducedMotion.matches?goal:clamp(progress+(leaving?-1:1)*elapsed/1150,0,1)
      if(progress!==goal)invalidate()
    }
    // Keep the LP spinning in the room, without redrawing an off-screen deck.
    if(area==='records'||(!area&&playerVisible)||shelf.transitioning())shelf.update(now,area==='records'&&ready(),progress===0)
    if(leaving&&!progress){
      leaving=false
      area=null
      controls.enabled=true
      onChange(null)
    }
    const deskGlow=Number(hover==='desk')
    if(glow!==deskGlow){
      const step=reducedMotion.matches?1:Math.min(1,elapsed/135)
      glow=lerp(glow,deskGlow,step)
      if(Math.abs(glow-deskGlow)<.01)glow=deskGlow
      else invalidate()
      for(const material of displays)material.emissive.setScalar(1+.35*glow)
    }
    if(!active())return camera
    if(area==='records'){
      frameRecords(lens,camera,controls.target,origin,progress,canvas.clientHeight)
      root.toggleAttribute('data-records-ready',ready())
      return lens
    }
    frameDesk(lens,camera,controls.target,screen,progress,look)
    if(progress===1&&(closeup||selected)){
      if(!closeup||reducedMotion.matches)framing=selected
      const approaching=selected===framing
      closeup=reducedMotion.matches?1:clamp(closeup+(approaching?1:-1)*elapsed/620,0,1)
      // Escape during a pan backs away from the current pose without snapping.
      if(!closeup)pan=null
      if(pan&&approaching){
        pan.progress+=elapsed/pan.duration
        if(pan.progress>=1)pan=null
      }
      const width=frameMonitor(lens,screens[framing],canvas,closeup,pan)
      if(closeup===1&&approaching&&!pan){
        root.style.setProperty('--lcd-width',width+'px')
        root.toggleAttribute('data-monitor-ready',true)
      }
      if(pan||!approaching||closeup!==1)invalidate()
    }
    return lens
  }
  function turn(x,y){
    // Keep the open top and side of the diorama out of the seated view.
    // Narrow screens and tighter zooms have more room to look around.
    const aspect=canvas.clientWidth/canvas.clientHeight
    const height=halfHeight(aspect)/(seatDistance*look.zoom)
    const width=aspect*height
    const side=clamp(1.12-Math.atan(width),.08,.81)
    look.yaw=clamp(look.yaw+x,-side,side)
    const up=.96-Math.atan(height)-.48*Math.abs(look.yaw)*Math.min(1,width*1.45)
    look.pitch=clamp(look.pitch+y,-.39,Math.min(.45,up))
    invalidate()
  }
  function zoom(amount){
    look.zoom=clamp(look.zoom*amount,.9,3.25)
    turn(0,0)
  }
  function key(event){
    if(selected||leaving)return true
    const shortcut=event.key.toLowerCase()
    const plain=!event.ctrlKey&&!event.metaKey&&!event.altKey
    if(area==='records'){
      if(plain&&ready()&&(event.key==='ArrowLeft'||event.key==='ArrowRight')){
        shelf.step(event.key==='ArrowLeft'?-1:1)
        return true
      }
      return false
    }
    if(!active()&&shortcut==='v'&&plain){
      visit('records')
      return true
    }
    if(area==='desk'&&(shortcut==='s'||shortcut==='p')&&plain){
      visitMonitor(shortcut==='s'?'skills':'portfolio')
      return true
    }
    if(event.key==='Enter'&&!event.repeat){
      if(!active())visit('desk')
      else visitMonitor('terminal')
      return true
    }
    if(!active())return false
    switch(event.key){
      case 'ArrowRight':turn(-.105,0);break
      case 'ArrowLeft':turn(.105,0);break
      case 'ArrowUp':turn(0,.078);break
      case 'ArrowDown':turn(0,-.078);break
      case '=':case '+':zoom(1.18);break
      case '-':zoom(1/1.18);break
      case '0':case 'Home':reset();break
      default:return false
    }
    return true
  }
  function over(event){
    const rect=canvas.getBoundingClientRect()
    const point=new T.Vector2(
      2*(event.clientX-rect.left)/rect.width-1,1-2*(event.clientY-rect.top)/rect.height)
    if(!active())return hit(camera,point)
    if(area==='records'&&ready())return shelf.pick(lens,point)
    if(!seated())return null
    ray.setFromCamera(point,lens)
    const target=ray.intersectObjects(targets,false)[0]?.object
    if(!target)return null
    return Object.keys(screens).find(key=>screens[key]===target)
  }
  function down(event){
    if(selected){event.preventDefault();return}
    highlight(null)
    hoverScreen(null)
    if(!event.isPrimary||event.button!==0)press=null
    if(event.button!==0)return
    const point=new T.Vector2(event.clientX,event.clientY)
    pointers.set(event.pointerId,point)
    if(active())canvas.setPointerCapture(event.pointerId)
    if(event.isPrimary&&pointers.size===1&&!event.ctrlKey&&!event.shiftKey){
      const target=over(event)
      if(target!==null)press={point:point.clone(),target}
    }
  }
  function move(event){
    const prev=pointers.get(event.pointerId)
    if(!prev){
      if(!event.buttons&&event.pointerType!=='touch'){
        if(!active())highlight(over(event))
        else if(area==='records')hoverAlbum(over(event))
        else hoverScreen(over(event))
      }
      return
    }
    const next=new T.Vector2(event.clientX,event.clientY)
    if(press&&press.point.distanceTo(next)>tapRadius(event))press=null
    if(seated()&&!press){
      if(pointers.size===1){
        const scale=2.1/(Math.min(canvas.clientWidth,canvas.clientHeight)*look.zoom)
        turn((next.x-prev.x)*scale,(next.y-prev.y)*scale)
      }else if(pointers.size===2){
        const other=Array.from(pointers.values()).find(p=>p!==prev)
        zoom(next.distanceTo(other)/Math.max(1,prev.distanceTo(other)))
      }
    }
    prev.copy(next)
  }
  function up(event){
    const start=press
    press=null
    pointers.delete(event.pointerId)
    if(start&&event.type==='pointerup'&&event.isPrimary&&event.button===0&&
      Math.hypot(start.point.x-event.clientX,start.point.y-event.clientY)<=tapRadius(event)&&start.target===over(event)){
      if(seated())visitMonitor(start.target)
      else if(area==='records')shelf.select(start.target)
      else visit(start.target)
    }
  }
  const options={signal:events.signal}
  canvas.addEventListener('pointerdown',down,options)
  canvas.addEventListener('pointermove',move,options)
  canvas.addEventListener('pointerup',up,options)
  canvas.addEventListener('pointercancel',up,options)
  canvas.addEventListener('pointerleave',()=>{
    highlight(null)
    hoverScreen(null)
    hoverAlbum(null)
  },options)
  canvas.addEventListener('wheel',event=>{
    if(!active())return
    event.preventDefault()
    if(seated())zoom(Math.exp(-clamp(event.deltaY,-200,200)*.0015))
  },{...options,passive:false})
  window.addEventListener('keydown',event=>{
    if(area==='records'&&event.target!==canvas&&!event.defaultPrevented&&key(event)){
      event.preventDefault()
    }
    if(event.key==='Escape'&&active()&&!event.repeat&&!event.isComposing){
      event.preventDefault()
      visit(null)
    }
  },options)
  return {active,visit,visitMonitor,stepAlbum:shelf.step,stopAlbum:shelf.stop,update,key,zoom,reset,placeLabel,dispose:()=>events.abort()}
}
