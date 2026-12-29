import {Vector3,MathUtils} from 'three'
import {roomBounds} from './walls.js'
import {penetration,surfaceBelow} from './roomCollisions.js'
import {bottleHeight,bottleRadius as radius} from './bottle.js'

const up=new Vector3(0,1,0)
const span=bottleHeight-2*radius
const inverseMass=1.22 // Each end carries half the weight of the filled bottle.

// Two masses with a fixed separation give the bottle a pivot at either
// end. Hitting the cap tips it, while a hit near the middle also slides it.
export function bottlePhysics(bottle,solids){
  const home=bottle.position.clone(),pose=bottle.quaternion.clone()
  const foot=bottle.getWorldPosition(new Vector3())
  const end=height=>({p:foot.clone().addScaledVector(up,height),v:new Vector3()})
  const base=end(radius),cap=end(bottleHeight-radius)
  const axis=new Vector3(),normal=new Vector3(),delta=new Vector3(),relative=new Vector3()
  const center=new Vector3()
  let active=false,quiet=0,hit=false

  function reset(){
    base.p.copy(foot).addScaledVector(up,radius)
    cap.p.copy(foot).addScaledVector(up,bottleHeight-radius)
    base.v.setScalar(0)
    cap.v.setScalar(0)
    hit=active=false
    quiet=0
    bottle.position.copy(home)
    bottle.quaternion.copy(pose)
  }
  function contact(position,velocity,ballRadius){
    axis.subVectors(cap.p,base.p)
    const t=MathUtils.clamp(delta.subVectors(position,base.p).dot(axis)/axis.lengthSq(),0,1)
    normal.copy(delta).addScaledVector(axis,-t)
    const distance=normal.length()
    if(!distance||distance>=ballRadius+radius)return false
    normal.multiplyScalar(1/distance)
    position.addScaledVector(normal,ballRadius+radius-distance)
    relative.copy(velocity).addScaledVector(base.v,t-1).addScaledVector(cap.v,-t)
    const incoming=-relative.dot(normal)
    if(incoming<=0)return false
    if(!active&&incoming<.65){
      velocity.addScaledVector(normal,incoming)
      return false
    }
    const impulse=1.38*incoming/(1+inverseMass*((1-t)**2+t*t))
    velocity.addScaledVector(normal,impulse)
    base.v.addScaledVector(normal,-impulse*(1-t)*inverseMass)
    cap.v.addScaledVector(normal,-impulse*t*inverseMass)
    active=hit=true
    quiet=0
    return true
  }

  function constrain(){
    axis.subVectors(cap.p,base.p)
    const distance=axis.length()
    axis.multiplyScalar(1/distance)
    const correction=(distance-span)*.5
    base.p.addScaledVector(axis,correction)
    cap.p.addScaledVector(axis,-correction)
    const separating=relative.subVectors(cap.v,base.v).dot(axis)*.5
    base.v.addScaledVector(axis,separating)
    cap.v.addScaledVector(axis,-separating)
  }
  function bounce(v,n){
    const incoming=v.dot(n)
    if(incoming>=0)return
    v.addScaledVector(n,-incoming)
    // Friction is limited by the normal impulse, even in a glancing hit.
    v.multiplyScalar(Math.max(0,1+.27*incoming/Math.max(v.length(),.001)))
    if(incoming<-.72)v.addScaledVector(n,-.28*incoming)
  }
  function collide({p,v}){
    for(const body of solids){
      const depth=penetration(p,radius,body,normal)
      if(!depth)continue
      p.addScaledVector(normal,depth)
      bounce(v,normal)
    }
    if(p.y<radius){
      p.y=radius
      bounce(v,up)
    }
    const x=MathUtils.clamp(p.x,roomBounds.left+radius,roomBounds.right-radius)
    const z=MathUtils.clamp(p.z,roomBounds.back+radius,roomBounds.front-radius)
    if(x!==p.x)bounce(v,normal.set(Math.sign(x-p.x),0,0))
    if(z!==p.z)bounce(v,normal.set(0,0,Math.sign(z-p.z)))
    p.x=x
    p.z=z
  }
  function step(dt,gravity){
    if(!active)return
    for(const {p,v} of [base,cap]){
      v.y-=gravity*dt
      v.multiplyScalar(1-.35*dt)
      p.addScaledVector(v,dt)
    }
    for(let i=0;i<3;i++){
      constrain()
      collide(base)
      collide(cap)
    }
    quiet=base.v.lengthSq()+cap.v.lengthSq()<.005?quiet+dt:0
    if(quiet>.15){
      active=false
      base.v.setScalar(0)
      cap.v.setScalar(0)
    }
  }
  function sync(){
    axis.subVectors(cap.p,base.p).normalize()
    bottle.position.copy(base.p).addScaledVector(axis,-radius)
    bottle.parent.worldToLocal(bottle.position)
    bottle.quaternion.setFromUnitVectors(up,axis)
    center.lerpVectors(base.p,cap.p,.5)
    bottle.userData.placeShadow?.(center,axis,surfaceBelow(center,solids))
  }
  return {step,sync,contact,reset,moving:()=>active,hit:()=>hit}
}
