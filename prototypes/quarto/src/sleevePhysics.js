import {MathUtils,Quaternion,Vector3} from 'three'

const {clamp,smoothstep}=MathUtils
const edge=.352,thickness=.017,rest=thickness+.002
const release=.18
const up=new Vector3(0,1,0)

// One collision box per jacket. Its centre is also the pivot of the fall.
// A ball striking the front compresses the jacket against the wall before
// it springs over the wooden lip, rotates face up and skids on the parquet.
export function sleeveBody(sleeve){
  const pivot=sleeve.parent
  const home=pivot.position.clone()
  const target=pivot.getWorldPosition(new Vector3())
  const upright=sleeve.getWorldQuaternion(new Quaternion())
  const center=target.clone(),rotation=upright.clone()
  const body={
    center,rotation,inverse:rotation.clone().invert(),
    half:new Vector3(edge,edge,thickness),bounce:.56
  }
  const side=Math.sign(home.x)
  let time=0,end=0,land=0,lift=0,speed=0,yaw=0,drift=0
  let down=false,returning=false
  const moving=()=>returning||(down&&time<end)

  function knock(position,velocity,impact,gravity){
    if(down||impact<.8)return
    const strength=clamp(impact/8,0,1)
    const offset=clamp((position.x-target.x)/edge,-1,1)
    lift=2.15+.45*strength
    speed=2.2+.52*strength
    yaw=.12*offset-.13*side+clamp(velocity.x*.009,-.065,.065)
    drift=side*.085+offset*.024
    land=(lift+Math.sqrt(lift*lift+2*gravity*(target.y-rest)))/gravity
    end=release+land+.26
    down=body.disabled=true
  }
  function reset(){
    time=0
    down=returning=body.disabled=false
    center.copy(target)
    rotation.copy(upright)
    body.inverse.copy(rotation).invert()
    body.half.set(edge,edge,thickness)
    pivot.position.copy(home)
    pivot.quaternion.identity()
    sleeve.userData.placeShadow?.(target,false)
  }
  function restore(instant){
    if(!down)return
    if(instant)return reset()
    returning=body.disabled=true
  }
  function step(dt,gravity){
    if(!moving())return
    time=Math.min(end,time+(returning?-1.8:1)*dt)
    if(time<=0)return reset()
    // A short rock against the backing gives the ball time to rebound.
    const rock=Math.sin(Math.PI*Math.min(time/release,1))
    const flying=Math.max(0,time-release)
    const t=Math.min(flying,land)
    const skid=clamp((flying-land)/.26,0,1)
    const bounce=clamp((flying-land)/.14,0,1)
    const roll=smoothstep(flying,.055,land)
    const travel=t+.075*skid*(2-skid)
    center.set(
      target.x+drift*roll,
      target.y+.016*rock+lift*t-.5*gravity*t*t+.11*bounce*(1-bounce),
      target.z+speed*travel
    )
    pivot.position.copy(home).add(center).sub(target)
    pivot.rotation.set(
      (-Math.PI/2-sleeve.rotation.x)*roll-.018*rock,
      yaw*travel/(land+.075),
      (.075*Math.sin(roll*Math.PI)+.036*rock)*(side||1),'YXZ'
    )
    if(time===end){
      // The ball can roll onto the fallen sleeve on subsequent kicks.
      body.disabled=false
      rotation.setFromAxisAngle(up,yaw)
      body.inverse.copy(rotation).invert()
      body.half.set(edge,thickness,edge)
    }
    sleeve.userData.placeShadow?.(center,true)
  }
  body.album={target,knock,reset,step,restore,moving,down:()=>down}
  return body
}
