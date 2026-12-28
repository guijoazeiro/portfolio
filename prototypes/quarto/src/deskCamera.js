import * as T from 'three'

const {lerp,clamp,smoothstep,radToDeg}=T.MathUtils
const upAxis=new T.Vector3(0,1,0)
const seatDistance=1.74
const halfHeight=aspect=>clamp(1.97/aspect,.84,1.8)
const tapRadius=event=>event.pointerType==='touch'?9:5

// The orbit camera stays parked. A long lens starts at its framing
// (including off-centre projections), then opens up as we pass the chair.
export function frameDesk(camera,orbit,target,screen,progress,look){
  const t=T.MathUtils.smootherstep(progress,0,1)
  const aspect=(orbit.right-orbit.left)/(orbit.top-orbit.bottom)
  const half=(orbit.top-orbit.bottom)/(2*orbit.zoom)
  const center=new T.Vector3(0,(orbit.top+orbit.bottom)/2,0)
    .applyQuaternion(orbit.quaternion).add(target)
  const seat=screen.clone().add(new T.Vector3(0,-.148,0))
  const aim=center.lerp(seat,t)
  const pitch=.255
  const straight=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-pitch)
  camera.quaternion.slerpQuaternions(orbit.quaternion,straight,t)
  // Frame the complete row on desktop. In portrait, keep the centre
  // monitor legible and let the visitor turn to the other two.
  const finish=halfHeight(aspect)
  const height=half*Math.pow(finish/half,t)
  const radius=seatDistance/(.0003+.9997*t*t)
  camera.position.set(0,0,radius).applyQuaternion(camera.quaternion).add(aim)
  camera.position.y+=.46*Math.sin(t*Math.PI)
  camera.lookAt(aim)
  const turn=smoothstep(t,.55,1)
  camera.rotateOnWorldAxis(upAxis,look.yaw*turn)
  camera.rotateX(look.pitch*turn)
  camera.zoom=lerp(1,look.zoom,turn)
  camera.aspect=aspect
  camera.fov=2*radToDeg(Math.atan(height/camera.position.distanceTo(aim)))
  camera.near=Math.max(.08,radius-12)
  camera.far=radius+18
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}

// Check the nearest solid surface, not a rectangle around the whole setup.
// The floor shadows, bulb halos and sunbeams must never intercept a click.
export function deskPicker(scene){
  scene.updateMatrixWorld(true)
  const candidates=[],area=new T.Box3(),raycaster=new T.Raycaster()
  scene.traverse(obj=>{
    if(!obj.isMesh||!obj.material.colorWrite)return
    if(obj.material.transparent&&(!obj.material.isMeshStandardMaterial||obj.material.opacity<.8))return
    const box=new T.Box3().setFromObject(obj)
    if(obj.userData.pick==='desk')area.union(box)
    candidates.push({obj,box})
  })
  return (camera,point)=>{
    raycaster.setFromCamera(point,camera)
    if(!raycaster.ray.intersectsBox(area))return false
    const hits=[]
    for(const {obj,box} of candidates){
      if(raycaster.ray.intersectsBox(box))raycaster.intersectObject(obj,false,hits)
    }
    return hits[0]?.object.userData.pick==='desk'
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

export function deskNavigation({canvas,scene,desk,camera,controls,invalidate,reducedMotion,onChange,onMonitorChange}){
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
  const hit=deskPicker(scene)
  const pointers=new Map()
  const look={yaw:0,pitch:0,zoom:1}
  const root=canvas.parentElement
  const events=new AbortController()
  let press=null,hover=false,glow=0,progress=0,atDesk=false,last=0
  let selected=null,framing=null,closeup=0,pan=null
  const active=()=>atDesk||progress>0
  const seated=()=>atDesk&&progress===1&&!selected&&!closeup
  function highlight(value){
    if(hover===value)return
    hover=value
    root.toggleAttribute('data-over-desk',value)
    invalidate()
  }
  function placeLabel(){
    if(active())turn(0,0)
    const p=anchor.clone().project(camera)
    root.style.setProperty('--desk-x',((p.x+1)*50)+'%')
    root.style.setProperty('--desk-y',((1-p.y)*50)+'%')
    root.toggleAttribute('data-desk-outside',Math.abs(p.x)>1||Math.abs(p.y)>1)
    highlight(false)
  }
  function reset(){
    Object.assign(look,{yaw:0,pitch:0,zoom:1})
    invalidate()
  }
  function visit(value){
    if(selected)return visitMonitor(null)
    if(atDesk===value)return
    if(value)reset()
    atDesk=value
    hoverScreen(null)
    controls.enabled=false
    press=null
    pointers.clear()
    highlight(false)
    last=performance.now()
    if(value)onChange(true)
    canvas.focus({preventScroll:true})
    invalidate()
  }
  function hoverScreen(name){
    for(const id of Object.keys(screens))root.toggleAttribute('data-over-'+id,name===id)
  }
  function visitMonitor(name){
    if(!atDesk||selected===name)return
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
    const goal=Number(atDesk)
    if(reducedMotion.matches){
      pan=null
      if(!selected)closeup=0
    }
    if(progress!==goal&&!closeup){
      progress=reducedMotion.matches?goal:clamp(progress+(atDesk?1:-1)*elapsed/1150,0,1)
      if(progress!==goal)invalidate()
    }
    if(!active()&&!controls.enabled){
      controls.enabled=true
      onChange(false)
    }
    if(glow!==Number(hover)){
      const step=reducedMotion.matches?1:Math.min(1,elapsed/135)
      glow=lerp(glow,Number(hover),step)
      if(Math.abs(glow-Number(hover))<.01)glow=Number(hover)
      else invalidate()
      for(const material of displays)material.emissive.setScalar(1+.35*glow)
    }
    if(!active())return camera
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
    if(selected)return true
    const shortcut=event.key.toLowerCase()
    if(atDesk&&(shortcut==='s'||shortcut==='p')&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
      visitMonitor(shortcut==='s'?'skills':'portfolio')
      return true
    }
    if(event.key==='Enter'&&!event.repeat){
      if(!active())visit(true)
      else if(atDesk)visitMonitor('terminal')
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
    if(!seated())return false
    ray.setFromCamera(point,lens)
    const target=ray.intersectObjects(targets,false)[0]?.object
    if(!target)return null
    return Object.keys(screens).find(key=>screens[key]===target)
  }
  function down(event){
    if(selected){event.preventDefault();return}
    highlight(false)
    hoverScreen(null)
    if(!event.isPrimary||event.button!==0)press=null
    if(event.button!==0)return
    const point=new T.Vector2(event.clientX,event.clientY)
    pointers.set(event.pointerId,point)
    if(active())canvas.setPointerCapture(event.pointerId)
    if(event.isPrimary&&pointers.size===1&&!event.ctrlKey&&!event.shiftKey){
      const target=over(event)
      if(target)press={point:point.clone(),target}
    }
  }
  function move(event){
    const prev=pointers.get(event.pointerId)
    if(!prev){
      if(!event.buttons&&event.pointerType!=='touch'){
        if(!active())highlight(over(event))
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
      else visit(true)
    }
  }
  const options={signal:events.signal}
  canvas.addEventListener('pointerdown',down,options)
  canvas.addEventListener('pointermove',move,options)
  canvas.addEventListener('pointerup',up,options)
  canvas.addEventListener('pointercancel',up,options)
  canvas.addEventListener('pointerleave',()=>{
    highlight(false)
    hoverScreen(null)
  },options)
  canvas.addEventListener('wheel',event=>{
    if(!active())return
    event.preventDefault()
    if(seated())zoom(Math.exp(-clamp(event.deltaY,-200,200)*.0015))
  },{...options,passive:false})
  window.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&atDesk&&!event.repeat&&!event.isComposing){
      event.preventDefault()
      visit(false)
    }
  },options)
  return {active,visit,visitMonitor,update,key,zoom,reset,placeLabel,dispose:()=>events.abort()}
}
