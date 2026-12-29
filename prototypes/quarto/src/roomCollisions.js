import {Vector3,Quaternion,MathUtils} from 'three'
import {sleeveBody} from './sleevePhysics.js'
import {planterBody,portraitBody} from './wallPhysics.js'

const up=new Vector3(0,1,0)

// Small solid primitives in each piece's own coordinates. Don't include
// shadows, foliage or the empty space under the desktop in a bounding box.
export function furniture(scene){
  const solids=[]
  function part(name){
    const group=scene.getObjectByName(name)
    function solid(x,y,z,bounce,angle=0){
      const center=group.localToWorld(new Vector3(x,y,z))
      const rotation=group.getWorldQuaternion(new Quaternion())
      if(angle)rotation.multiply(new Quaternion().setFromAxisAngle(up,angle))
      const item={center,bounce,rotation,inverse:rotation.clone().invert()}
      solids.push(item)
      return item
    }
    return {
      box(x,y,z,w,h,d,bounce=.57,angle=0){
        solid(x,y,z,bounce,angle).half=new Vector3(w/2,h/2,d/2)
      },
      post(x,y,z,r,h,bounce=.58){
        Object.assign(solid(x,y,z,bounce),{r,height:h/2})
      }
    }
  }
  const bed=part('Cama')
  // The duvet rounds off above the frame. Leave room for a lob over its edge.
  bed.box(1.57,.32,0,3.15,.64,2.26,.38)
  bed.box(1.54,.74,0,3.08,.20,2.04,.29)
  bed.box(.065,.67,0,.16,1.08,2.07)
  const frame=scene.getObjectByName('Quadro do Pelé')
  const hanger=scene.getObjectByName('Suspensão da jiboia')
  if(frame)solids.push(portraitBody(frame))
  if(hanger)solids.push(planterBody(hanger))
  const table=part('Mesa de cabeceira')
  table.box(0,.372,0,.775,.744,.689)
  table.post(-.132,1.03,-.06,.05,.58)
  table.post(-.132,1.33,-.06,.27,.24)
  const shelf=part('Estante de discos')
  shelf.box(0,.68,0,2.46,.98,.83)
  for(const x of [-.934,.934])shelf.box(x,1.53,.036,.436,.708,.49,.46)
  shelf.box(0,1.29,.035,1.16,.24,.76,.45)
  shelf.box(0,1.91,-.346,2.39,.064,.19)
  for(const sleeve of scene.getObjectsByProperty('name','Capa de vinil')){
    solids.push(sleeveBody(sleeve))
  }
  for(const x of [-1.077,1.077])for(const z of [-.3,.3])shelf.post(x,.11,z,.05,.22)
  const desk=part('Mesa do setup')
  desk.box(-.039,1.04,0,4.262,.108,1.025)
  desk.box(-1.727,.49,-.009,.767,.98,.944)
  for(const z of [-.422,.422]){
    desk.box(1.991,.49,z,.07,.98,.066,.69)
    desk.box(.301,.955,z,3.349,.064,.045)
  }
  desk.box(1.991,.048,0,.069,.056,.908)
  desk.box(.26,.87,-.374,3.128,.065,.202)
  desk.box(1.706,1.43,-.01,.68,.67,.504,.47)
  desk.box(-.252,1.14,.285,.86,.084,.36,.42)
  desk.box(.441,1.15,.281,.15,.09,.23,.44)
  for(const side of [-1,0,1]){
    const x=-.362+side*.96,z=-.235+Math.abs(side)*.114
    desk.box(x,1.613,z,.96,.572,.078,.49,-side*.24)
    desk.post(x,1.241,z-.078,.053,.29)
  }
  const chair=part('Cadeira do setup')
  chair.post(0,.28,0,.087,.49)
  for(let i=0;i<5;i++){
    const a=.12+i*Math.PI*.4,x=Math.sin(a),z=Math.cos(a)
    chair.box(.267*x,.164,.267*z,.1,.091,.50,.55,a)
    chair.post(.52*x,.075,.52*z,.069,.15,.53)
  }
  chair.box(0,.606,-.032,.802,.18,.748,.36)
  chair.box(0,1.07,.43,.72,1.05,.136,.43)
  for(const x of [-.444,.444])chair.box(x,.735,.012,.126,.4,.39,.53)
  part('Costela-de-adão').post(0,-.298,0,.271,.672,.49)
  part('Espada-de-são-jorge').post(0,-.222,0,.215,.521,.49)
  return solids
}

const local=new Vector3(),face=new Vector3()
// Sphere against an oriented box or cylinder, returning the
// penetration depth and an outward world-space contact normal.
export function penetration(point,radius,body,normal){
  if(body.disabled)return 0
  const h=body.half?.y??body.height
  // Both hanging objects can tilt beyond their local half-height.
  if(!body.plant&&!body.portrait&&Math.abs(point.y-body.center.y)>=h+radius)return 0
  local.subVectors(point,body.center).applyQuaternion(body.inverse)
  const {x,y,z}=local
  if(body.half){
    const half=body.half
    normal.set(x-MathUtils.clamp(x,-half.x,half.x),y-MathUtils.clamp(y,-h,h),z-MathUtils.clamp(z,-half.z,half.z))
  }else{
    const scale=1-body.r/Math.max(body.r,Math.hypot(x,z))
    normal.set(x*scale,y-MathUtils.clamp(y,-h,h),z*scale)
  }
  const distance=normal.length()
  if(distance>=radius||distance===0)return 0
  normal.multiplyScalar(1/distance).applyQuaternion(body.rotation)
  return radius-distance
}

export function surfaceBelow(point,solids){
  let height=0
  for(const body of solids){
    if(body.disabled)continue
    if(body.portrait){
      // Project straight down onto the sloping glass on the bed.
      face.set(0,0,1).applyQuaternion(body.rotation)
      if(face.y<.4)continue
      local.subVectors(point,body.center)
      const distance=(local.dot(face)-body.half.z)/face.y
      if(distance<0||point.y-distance<=height)continue
      local.y-=distance
      local.applyQuaternion(body.inverse)
      if(Math.abs(local.x)<=body.half.x&&Math.abs(local.y)<=body.half.y)height=point.y-distance
      continue
    }
    const top=body.center.y+(body.half?.y??body.height)
    if(top<=height||top>point.y)continue
    local.subVectors(point,body.center).applyQuaternion(body.inverse)
    if(body.half?Math.abs(local.x)<=body.half.x&&Math.abs(local.z)<=body.half.z
      :local.x**2+local.z**2<=body.r**2)height=top
  }
  return height
}
