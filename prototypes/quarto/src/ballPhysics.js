import {Vector3,Quaternion,MathUtils} from 'three'
import {ballRadius as radius} from './football.js'
import {bottlePhysics} from './bottlePhysics.js'
import {penetration} from './roomCollisions.js'
import {roomBounds} from './walls.js'

const up=new Vector3(0,1,0)
const stepsPerSecond=180
const step=1/stepsPerSecond
const gravity=18
const airDrag=.13

export function shotVelocity(direction,power,loft=0){
  const force=MathUtils.clamp(power,0,1)
  const velocity=new Vector3(direction.x,0,direction.z).normalize().multiplyScalar(2.1+9.2*force)
  velocity.y=.5+3.1*force+6.1*loft
  return velocity
}

// Solve the arc to a point on a target. Only the initial impulse changes.
// Any intervening furniture can still block the shot.
export function lobVelocity(origin,target,minApex=2.1){
  const velocity=new Vector3().subVectors(target,origin)
  const distance=Math.hypot(velocity.x,velocity.z)
  const apex=Math.max(origin.y+.25,target.y+.4,minApex,Math.min(1.65+distance*.36,3.58))
  const lift=Math.sqrt(2*gravity*(apex-origin.y))
  const time=(lift+Math.sqrt(2*gravity*(apex-target.y)))/gravity
  velocity.multiplyScalar(airDrag/(1-Math.exp(-airDrag*time)))
  velocity.y=lift+gravity*step/2
  return velocity
}

// Stop the dotted guide at the first surface instead of drawing through it.
export function flightPath(origin,initial,solids){
  const p=origin.clone(),v=initial.clone(),n=new Vector3()
  const {left,right,back,front,height}=roomBounds
  const points=[p.clone()]
  for(let i=1;i<=stepsPerSecond*2;i++){
    v.y-=gravity*step
    p.addScaledVector(v,step)
    const stop=p.y<radius||p.y>height-radius||p.x<left+radius||p.x>right-radius||
      p.z<back+radius||p.z>front-radius||solids.some(body=>penetration(p,radius,body,n)>0)
    if(stop||i%5===0)points.push(p.clone())
    if(stop)break
    v.x*=1-airDrag*step
    v.z*=1-airDrag*step
  }
  return points
}

// Fixed substeps keep the thin monitor frames and the bottle in play on slow frames.
export function ballPhysics(ball,solids,bottle){
  const prop=bottle&&bottlePhysics(bottle,solids)
  const albums=solids.filter(body=>body.album).map(body=>body.album)
  const portrait=solids.find(body=>body.portrait)?.portrait
  const plant=solids.find(body=>body.plant)?.plant
  const props=[...albums,portrait,plant].filter(Boolean)
  const {position,quaternion}=ball
  const home=position.clone(),pose=quaternion.clone()
  const velocity=new Vector3(),spin=new Vector3(),axis=new Vector3()
  const normal=new Vector3(),turn=new Quaternion()
  let moving=false,carry=0,lofted=false,quiet=0,protectShelf=false

  function launch(initial){
    protectShelf=false
    velocity.copy(initial)
    lofted=initial.y>3.6||position.y>radius+.48
    if(!lofted)velocity.y=lowShot(initial.y)
    spin.set(velocity.z,0,-velocity.x).multiplyScalar(.65/radius)
    moving=true
    carry=0
    quiet=0
  }
  function kick(direction,power){
    launch(shotVelocity(direction,power))
  }
  // Keep casual taps low even when a caster redirects the ball.
  function lowShot(speed){
    const remaining=Math.max(0,radius+.48-position.y)
    return Math.min(speed,Math.sqrt(2*gravity*remaining))
  }
  function reset(){
    for(const item of props)item.reset()
    prop?.reset()
    prop?.sync()
    position.copy(home)
    quaternion.copy(pose)
    velocity.setScalar(0)
    spin.setScalar(0)
    moving=false
    carry=0
  }
  function rebound(n,bounce){
    const incoming=velocity.dot(n)
    if(incoming>=0)return
    const restitution=incoming<-.65?bounce:0
    velocity.addScaledVector(n,-incoming*(1+restitution))
    if(!lofted&&velocity.y>0)velocity.y=lowShot(velocity.y)
  }
  function collide(body){
    const depth=penetration(position,radius,body,normal)
    if(!depth)return false
    if(body.portrait&&!body.portrait.down()){
      const impact=-velocity.dot(normal)
      if(body.portrait.knock(position,impact))plant?.shake(impact)
    }
    if(body.plant)body.plant.strike(normal,velocity,-velocity.dot(normal))
    if(body.album&&!protectShelf&&!body.album.down()){
      const incoming=velocity.dot(normal)
      body.album.knock(position,velocity,-incoming,gravity)
      // The paper jacket absorbs some of the glancing component.
      if(body.album.down())velocity.multiplyScalar(.65).addScaledVector(normal,.35*incoming)
    }
    position.addScaledVector(normal,depth)
    rebound(normal,body.bounce)
    return normal.y>.96&&Math.abs(velocity.y)<.05
  }
  function limit(key,min,max){
    if(position[key]<min+radius){
      position[key]=min+radius
      velocity[key]=Math.abs(velocity[key])*.74
    }else if(position[key]>max-radius){
      position[key]=max-radius
      velocity[key]=-Math.abs(velocity[key])*.74
    }
  }
  function integrate(){
    velocity.y-=gravity*step
    position.addScaledVector(velocity,step)
    prop?.contact(position,velocity,radius)
    let supported=false
    for(const body of solids)if(collide(body))supported=true
    limit('x',roomBounds.left,roomBounds.right)
    limit('z',roomBounds.back,roomBounds.front)
    if(position.y<radius){
      position.y=radius
      rebound(up,.61)
      supported=velocity.y===0
    }else if(position.y>roomBounds.height-radius){
      position.y=roomBounds.height-radius
      velocity.y=-Math.abs(velocity.y)*.64
    }
    const speed=Math.hypot(velocity.x,velocity.z)
    const drag=supported?Math.max(0,1-2.55*step/Math.max(speed,.0001)):1-airDrag*step
    velocity.x*=drag
    velocity.z*=drag
    if(supported)spin.set(velocity.z,0,-velocity.x).multiplyScalar(1/radius)
    // At the junction of two curved edges neither normal points straight
    // up. Let the ball sleep once both contacts keep it nearly stationary.
    quiet=velocity.lengthSq()<.018?quiet+step:0
    if((supported&&speed<.04)||quiet>.2){
      velocity.setScalar(0)
      moving=false
      return
    }
    const rate=spin.length()
    if(rate>0){
      axis.copy(spin).multiplyScalar(1/rate)
      quaternion.premultiply(turn.setFromAxisAngle(axis,rate*step)).normalize()
    }
  }
  function restock(instant){
    // A shot already in flight must not dislodge a cover during playback.
    protectShelf=true
    // If a jacket was supporting the ball, let it settle on the floor.
    if(position.y>radius&&albums.some(album=>album.down()))moving=true
    for(const album of albums)album.restore(instant)
  }
  const active=()=>moving||!!prop?.moving()||props.some(item=>item.moving())
  function advance(seconds){
    carry+=Math.max(0,seconds)*stepsPerSecond
    while(active()&&carry>=1){
      for(const item of props)item.step(step,gravity)
      if(moving)integrate()
      else if(prop?.contact(position,velocity,radius))moving=true
      prop?.step(step,gravity)
      carry--
    }
    if(prop?.hit())prop.sync()
    if(!active())carry=0
    return active()
  }
  return {kick,launch,advance,reset,velocity,moving:active,rolling:()=>moving,prop,albums,portrait,plant,restock}
}
