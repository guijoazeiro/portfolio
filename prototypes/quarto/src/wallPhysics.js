import {MathUtils,Vector3} from 'three'
import {portraitSize} from './portrait.js'
import {ballRadius} from './football.js'

const {clamp,smoothstep}=MathUtils
// Clear the nightstand when kicking towards the wall from the starting spot.
const apex=3.62

// The metal bracket and ring stay on the wall. Only the cords and their
// load rotate, around the lower eye of the ring.
export function planterBody(pivot){
  const pot=pivot.getObjectByName('Jiboia da janela')
  const leaves=pot.getObjectByName('Folhas da jiboia')
  const origin=pivot.getWorldPosition(new Vector3())
  const length=-pot.position.y+.105
  const center=new Vector3(),aim=new Vector3()
  const rotation=pivot.quaternion,inverse=rotation.clone()
  let swing=0,lean=0,along=0,across=0,active=false,trail=0
  function pose(){
    pivot.rotation.set(swing,0,lean,'ZXY')
    center.set(0,-length,0).applyQuaternion(rotation).add(origin)
    // Meet the near side of the pot on the way down, below the cords.
    aim.copy(center)
    aim.y-=.32
    inverse.copy(rotation).invert()
    // The long vines follow a little later than the ceramic pot.
    if(leaves)leaves.rotation.set(trail*Math.cos(pot.rotation.y),0,trail*Math.sin(pot.rotation.y))
  }
  function push(side,depth){
    along=clamp(along+side,-1.95,1.95)
    across=clamp(across+depth,-.52,.52)
    active=true
  }
  function shake(impact){
    push(.58+.055*Math.min(impact,8),.18)
  }
  function strike(normal,velocity,impact){
    if(impact<.35)return
    const side=normal.z||-Math.sign(velocity.z)||1
    push(Math.sign(side)*(.86+.22*impact),-.36*normal.x)
  }
  function reset(){
    swing=lean=along=across=trail=0
    active=false
    pose()
  }
  function step(dt,gravity){
    if(!active)return
    along-=(gravity/length*Math.sin(swing)+2.1*along)*dt
    across-=(gravity/length*Math.sin(lean)+2.6*across)*dt
    swing+=along*dt
    lean+=across*dt
    // Repeated hits cannot wrap the hanger around the bracket or window.
    if(Math.abs(swing)>.38){swing=Math.sign(swing)*.38;along*=-.22}
    if(Math.abs(lean)>.095){lean=Math.sign(lean)*.095;across*=-.22}
    trail=MathUtils.damp(trail,-.52*swing-.075*along,9,dt)
    if(Math.hypot(swing,lean,along/4,across/4,trail)<.003)return reset()
    pose()
  }
  pose()
  const plant={node:pivot,center,aim,apex,shake,strike,step,reset,moving:()=>active}
  return {plant,center,rotation,inverse,r:.212,height:.139,bounce:.43}
}

// The lower rail slips out over the pillows. Track the top edge as it drops
// and rotate the whole frame around it, so the picture lands facing up.
export function portraitBody(frame){
  const {width,height}=portraitSize
  const home=frame.position.clone(),upright=frame.quaternion.clone()
  const center=frame.position,rotation=frame.quaternion,inverse=upright.clone().invert()
  const axis=new Vector3()
  const half=new Vector3(width/2,height/2,.056)
  // The top rail rests on the front pillows, the bottom on the duvet.
  const pillow=1.265,duvet=.872
  const drop=home.y+half.y-pillow
  const restAngle=-Math.acos((pillow-duvet)/height)
  const aim=home.clone()
  aim.x+=half.z+ballRadius-.012
  let down=false,active=false,time=0,tilt=0,side=0
  function knock(position,impact){
    if(down||impact<.55)return false
    side=clamp((position.z-home.z)/half.x,-1,1)
    tilt=(side<0?-1:1)*(.044+.05*Math.abs(side))
    active=down=true
    return true
  }
  function reset(){
    down=active=false
    time=0
    center.copy(home)
    rotation.copy(upright)
    inverse.copy(rotation).invert()
    frame.userData.setContact?.(1)
  }
  function step(dt,gravity){
    if(!active)return
    time+=dt
    const delay=.21
    const rock=Math.sin(Math.PI*Math.min(time/delay,1))
    const fall=Math.max(0,time-delay)
    const duration=Math.sqrt(2*drop/gravity)
    const t=Math.min(1,fall/duration),turn=smoothstep(t,0,1)
    const bounce=clamp((fall-duration)/.21,0,1)
    const spring=Math.sin(Math.PI*bounce)*(1-bounce)
    const pitch=restAngle*turn+.035*spring
    frame.rotation.set(pitch,Math.PI/2+tilt*turn,.061*rock*Math.sign(tilt),'YXZ')
    inverse.copy(rotation).invert()
    center.set(home.x+.36*turn,home.y+half.y-drop*t*t+.115*spring,home.z+(.07*side-.06)*turn)
    center.addScaledVector(axis.set(0,1,0).applyQuaternion(rotation),-half.y)
    frame.userData.setContact?.(1-smoothstep(t,0,.4))
    if(bounce===1)active=false
  }
  const portrait={node:frame,center:home,aim,apex,knock,reset,step,moving:()=>active,down:()=>down}
  return {portrait,center,rotation,inverse,half,bounce:.57}
}
