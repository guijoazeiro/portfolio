import * as T from 'three'
import {parkDuration,turntableMotion} from './turntableMotion.js'

const {lerp,smootherstep}=T.MathUtils
const returnDuration=1120
const loadDuration=1940

// Disc coordinates are local to the spindle, with +Z towards the listener.
// Follow the moving jacket while extracting the LP. Clear its edge before
// turning the disc, then align the hole before the last vertical drop.
function placeRecord({disc,sleeve},progress){
  disc.visible=progress>.1
  if(!disc.visible)return
  // A fractional frame at the end of arm parking can leave progress a
  // fraction below one. Keep the disc seated exactly on the spindle.
  if(progress>=1-1e-9){
    disc.position.set(0,0,0)
    disc.rotation.x=-Math.PI/2
    return
  }
  const slide=smootherstep(progress,.1,.49)
  const p=disc.position.set(sleeve.userData.opening*.695*slide,.352,0)
  disc.parent.worldToLocal(sleeve.localToWorld(p))
  const reach=smootherstep(progress,.48,.69)
  const align=smootherstep(progress,.55,.82)
  const lower=smootherstep(progress,.515,.91)
  const settle=smootherstep(progress,.885,1)
  p.x*=1-align
  p.z=lerp(p.z,.325,reach)*(1-smootherstep(progress,.69,.91))
  p.y=lerp(p.y,.07,lower)*(1-settle)
  disc.rotation.x=lerp(sleeve.rotation.x,-Math.PI/2,smootherstep(progress,.52,.86))
}

export function albumShelf(hifi,invalidate,reducedMotion,onSelect,onContact,initialIndex=null){
  let playing=null
  const drive=turntableMotion(hifi,id=>{
    playing=id
    onContact?.(id)
  })
  const discs=hifi.getObjectsByProperty('name','Vinil')
  const slots=hifi.getObjectsByProperty('name','Capa de vinil').map((sleeve,index)=>{
    const face=sleeve.getObjectByName('Arte do álbum')
    return {sleeve,face,disc:discs[index],light:face.material.emissiveIntensity,home:sleeve.position.clone(),
      tilt:sleeve.rotation.x,bounds:new T.Box3().setFromObject(sleeve),lift:0}
  })
  const ray=new T.Raycaster()
  const faces=slots.map(slot=>slot.face)
  let chosen=initialIndex,hovered=null,last=null
  let current=initialIndex,progress=initialIndex===null?0:1
  function pick(camera,point){
    ray.setFromCamera(point,camera)
    const hit=ray.intersectObjects(faces,false)[0]
    if(hit)return faces.indexOf(hit.object)
    // Keep the original footprint clickable as the sleeve lifts away.
    const index=slots.findIndex(slot=>ray.ray.intersectsBox(slot.bounds))
    return index===-1?null:index
  }
  function hover(index){
    if(hovered===index)return
    hovered=index
    invalidate()
  }
  function select(index){
    if(index===chosen)return
    chosen=index
    onSelect(index)
    invalidate()
  }
  function step(direction){
    const from=chosen??(direction>0?-1:0)
    select((from+direction+slots.length)%slots.length)
  }
  function stop(){
    if(chosen===null)return
    // The deck may have spent minutes off camera without a frame.
    last=null
    hovered=null
    select(null)
  }
  function update(now,ready,homeView){
    // Finish even a full exchange during the camera's 1.15 s retreat.
    // Keep the jacket and LP on the same clock until the record lands.
    const leaving=!ready&&chosen!==null&&(current!==chosen||progress<1)
    const pace=leaving?(parkDuration+returnDuration+loadDuration)/880:1
    const dt=last===null?0:Math.max(0,now-last)*pace
    const instant=reducedMotion.matches||(homeView&&chosen!==null)
    // Only one record moves at a time. A new selection reverses the current
    // path, even halfway through a change. Skip any superseded requests.
    let remaining=dt
    if(current!==chosen){
      if(current!==null&&progress===1){
        remaining=drive(slots[current].disc,remaining,false,instant)
      }
      const unload=progress*returnDuration
      progress=instant?0:Math.max(0,(unload-remaining)/returnDuration)
      remaining=Math.max(0,remaining-unload)
      if(progress===0){
        if(current!==null){
          slots[current].disc.visible=false
          slots[current].disc.rotation.z=0
        }
        current=chosen
      }
    }
    if(current!==null&&current===chosen){
      const load=(1-progress)*loadDuration
      progress=instant?1:Math.min(1,progress+remaining/loadDuration)
      if(progress===1){
        drive(slots[current].disc,Math.max(0,remaining-load),true,reducedMotion.matches)
      }
    }
    const changing=current!==null&&(current!==chosen||progress<1)
    let moving=changing||(current!==null&&!reducedMotion.matches)
    slots.forEach((slot,index)=>{
      const inUse=current===index&&(ready||changing)
      const preview=ready&&(hovered===index||chosen===index)
      const goal=inUse ? 1 : preview ? .43 : 0
      if(slot.lift===goal)return
      const next=T.MathUtils.damp(slot.lift,goal,14,dt/1000)
      slot.lift=instant||Math.abs(next-goal)<.002?goal:next
      moving ||= slot.lift!==goal
      const {sleeve,home,lift}=slot
      // Clear the wooden lip before moving out towards the listener.
      sleeve.position.y=home.y+.035*Math.min(1,lift*4)+.105*lift
      sleeve.position.z=home.z+.29*lift*lift
      sleeve.rotation.x=slot.tilt-.082*lift
      slot.face.material.emissiveIntensity=slot.light+.17*lift
      sleeve.updateMatrixWorld()
    })
    if(current!==null)placeRecord(slots[current],progress)
    last=moving?now:null
    if(moving)invalidate()
  }
  // Finish cueing or returning the LP off camera, including settling its sleeve.
  const transitioning=()=>chosen===null
    ? current!==null||last!==null
    : playing!==slots[chosen].disc.userData.album
  return {pick,hover,select,step,stop,update,transitioning}
}
