import {Vector3,MathUtils} from 'three'
import {ballPhysics,shotVelocity,lobVelocity,flightPath} from './ballPhysics.js'
import {furniture,surfaceBelow} from './roomCollisions.js'
import {ballRadius} from './football.js'

// Project the drag onto the floor along the orthographic camera's rays.
// This keeps the shot aligned with the pointer even after orbit and zoom.
export function shotDirection(camera,dx,dy){
  const sight=camera.getWorldDirection(new Vector3())
  const aim=new Vector3(dx,-dy,0).applyQuaternion(camera.quaternion)
  return aim.addScaledVector(sight,-aim.y/sight.y).normalize()
}

export function quickShot({x,z}){
  // Bank off the near edge to clear the narrow gap beside the bed.
  if(x<0&&z>2.5)return new Vector3(1,0,.265)
  if(x<-.1)return new Vector3(1,0,-.14)
  return new Vector3(x>1.1?-.56:.62,0,z>0?-1:1)
}

export function ballControls({room,button,canvas,camera,renderer,invalidate,onHits}){
  const {ball,shell,placeShadow}=room.football
  const solids=furniture(room.scene)
  const bottle=room.desk.getObjectByName('Garrafa de água')
  const motion=ballPhysics(ball,solids,bottle)
  const arc=button.querySelector('.flight path')
  const rings=button.querySelectorAll('.flight circle')
  const targets=[
    {center:bottle.localToWorld(new Vector3(0,.24,0)),aim:bottle.localToWorld(new Vector3(0,.32,0)),down:motion.prop.hit},
    ...motion.albums.map(({target,down})=>({center:target,aim:target,down})),
    {...motion.portrait,radius:.44,stretch:1.55},
    {...motion.plant,down:()=>false}
  ]
  const lob=target=>lobVelocity(ball.position,target.aim,target.apex)
  const shadows=[{node:bottle,moving:motion.prop.moving},motion.portrait,motion.plant].map(({node,moving})=>{
    const parts=[]
    node.traverse(obj=>{if(obj.isMesh&&obj.castShadow)parts.push(obj)})
    return {parts,moving,paused:false}
  })
  let hit=false,fallen=0,portraitDown=false,rolling=false
  const events=new AbortController()
  const root=canvas.parentElement
  const point=new Vector3()
  let drag=null,last=null

  function place(){
    point.copy(ball.position).project(camera)
    const diameter=2*ballRadius*canvas.clientHeight*camera.zoom/(camera.top-camera.bottom)
    button.style.setProperty('--ball-x',(point.x+1)*50+'vw')
    button.style.top=(1-point.y)*50+'%'
    button.style.setProperty('--diameter',diameter+'px')
    button.style.visibility=Math.abs(point.x)>1||Math.abs(point.y)>1?'hidden':''
  }
  function sync(){
    placeShadow(surfaceBelow(ball.position,solids))
    place()
    for(const shadow of shadows){
      const paused=shadow.moving()
      if(shadow.paused===paused)continue
      shadow.paused=paused
      for(const part of shadow.parts)part.castShadow=!shadow.paused
      renderer.shadowMap.needsUpdate=true
    }
    const count=motion.albums.filter(album=>album.down()).length
    if(hit!==motion.prop.hit()||count!==fallen||portraitDown!==motion.portrait.down()){
      hit=motion.prop.hit()
      fallen=count
      portraitDown=motion.portrait.down()
      onHits({bottle:hit,albums:fallen,portrait:portraitDown})
    }
  }
  function showMotion(){
    // The room uses cached shadow maps. Remove the old cast shadow at
    // launch and restore it at rest. A moving contact shadow fills the gap.
    rolling=motion.rolling()
    shell.castShadow=!rolling
    renderer.shadowMap.needsUpdate=true
    button.toggleAttribute('data-rolling',rolling)
    invalidate()
  }
  function cancel(){
    drag=null
    button.removeAttribute('data-aim')
    button.removeAttribute('data-held')
    button.removeAttribute('data-target')
    button.removeAttribute('data-loft')
    for(const ring of rings){
      ring.removeAttribute('r')
      ring.classList.remove('selected')
    }
  }
  function launch(velocity){
    cancel()
    motion.launch(velocity)
    last=performance.now()
    root.setAttribute('data-ball-played','')
    showMotion()
    canvas.focus({preventScroll:true})
  }
  function aimAt(index){
    const target=targets[index]
    if(!target.down())launch(lob(target))
  }
  function kick(high=false){
    if(high&&!hit)aimAt(0)
    else launch(shotVelocity(quickShot(ball.position),high?1:.78,high?1:0))
  }
  function restock(instant){
    motion.restock(instant)
    if(!fallen)return
    last=performance.now()
    sync()
    invalidate()
  }
  function reset(){
    cancel()
    motion.reset()
    root.removeAttribute('data-ball-played')
    showMotion()
    sync()
    canvas.focus({preventScroll:true})
  }
  function update(now){
    if(!motion.moving())return
    const seconds=MathUtils.clamp((now-last)/1000,0,.12)
    last=now
    if(drag)return
    const active=motion.advance(seconds)
    sync()
    if(rolling!==motion.rolling())showMotion()
    if(active)invalidate()
  }
  function start(e){
    if(!e.isPrimary||e.button!==0||drag)return
    const {left,top,width,height}=canvas.getBoundingClientRect()
    const project=world=>{
      const p=world.clone().project(camera)
      return {x:(p.x+1)*width/2,y:(1-p.y)*height/2}
    }
    const origin=project(ball.position)
    const scale=height*camera.zoom/(camera.top-camera.bottom)
    const goals=targets.map((target,i)=>{
      const ring=rings[i],p=project(target.center)
      const radius=Math.max(i?10:15,scale*(target.radius??.30))
      if(!target.down()){
        ring.setAttribute('cx',p.x-origin.x)
        ring.setAttribute('cy',p.y-origin.y)
        ring.setAttribute('r',radius)
      }
      return {target,ring,p,radius}
    })
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,max:MathUtils.clamp(width*.17,84,178),
      project,origin,goals,left,top}
    button.setPointerCapture(e.pointerId)
    button.setAttribute('data-held','')
  }
  function aim(e){
    if(e.pointerId!==drag?.id)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y,length=Math.hypot(dx,dy)
    const {origin,goals,project}=drag
    const power=Math.min(length/drag.max,1)
    // Resolve overlapping hit areas by screen distance on narrow views.
    let near=null,best=Infinity
    for(const goal of goals){
      if(goal.target.down()||length<=7)continue
      const distance=Math.hypot(e.clientX-drag.left-goal.p.x,(e.clientY-drag.top-goal.p.y)/(goal.target.stretch??1))
      if(distance<best&&distance<Math.max(24,goal.radius*1.28)){
        near=goal
        best=distance
      }
    }
    for(const goal of goals)goal.ring.classList.toggle('selected',goal===near)
    const loft=MathUtils.smoothstep(power,.57,1)
    drag.velocity=length<=7?null:near?lob(near.target):shotVelocity(shotDirection(camera,dx,dy),power,loft)
    button.toggleAttribute('data-aim',!!drag.velocity)
    button.toggleAttribute('data-target',!!near)
    button.toggleAttribute('data-loft',!!near||loft>0)
    if(near||loft>0){
      const path=flightPath(ball.position,drag.velocity,solids).map(point=>{
        const p=project(point)
        return (p.x-origin.x).toFixed(1)+','+(p.y-origin.y).toFixed(1)
      })
      arc.setAttribute('d','M'+path.join(' L'))
    }
    button.style.setProperty('--angle',Math.atan2(dy,dx)+'rad')
    button.style.setProperty('--reach',drag.max*power+'px')
    button.style.setProperty('--power',(near?360:power*360)+'deg')
  }
  function release(e){
    if(e.pointerId!==drag?.id)return
    aim(e)
    if(drag.velocity)launch(drag.velocity)
    else kick()
  }
  function abort(){
    if(!drag)return
    cancel()
    last=performance.now()
    invalidate()
  }
  const options={signal:events.signal}
  button.addEventListener('pointerdown',start,options)
  button.addEventListener('pointermove',aim,options)
  button.addEventListener('pointerup',release,options)
  button.addEventListener('pointercancel',abort,options)
  button.addEventListener('lostpointercapture',abort,options)
  button.addEventListener('click',e=>{if(e.detail===0)kick()},options)
  window.addEventListener('keydown',e=>{if(e.key==='Escape')abort()},options)
  window.addEventListener('blur',abort,options)
  return {kick,aimAt,reset,restock,place,update,dispose:()=>events.abort()}
}
