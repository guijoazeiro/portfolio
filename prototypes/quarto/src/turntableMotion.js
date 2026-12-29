import * as T from 'three'

const {clamp,lerp,smootherstep}=T.MathUtils
export const recordSurface=.2634
export const parkDuration=920
const startDuration=1680
const tau=Math.PI*2
const radiansPerMs=tau/1800 // 33⅓ RPM
const bearingHeight=.13

// The horizontal bearing is at the height of the two screws, not at the
// base of the tower. Swing in deck space and pitch in the arm's own frame.
export function mountArm(pivot){
  const bearing=new T.Group()
  bearing.name='Pivô do braço'
  bearing.position.y=bearingHeight
  pivot.add(bearing)
  const arm=new T.Group()
  arm.position.y=-bearingHeight
  bearing.add(arm)
  pose(bearing,0)
  return arm
}

function pose(bearing,cue){
  const lift=smootherstep(cue,.04,.265)
  const swing=smootherstep(cue,.235,.66)
  const drop=smootherstep(cue,.64,1)
  // At .075 rad the stylus sits 0.300 from the spindle, just inside the rim.
  const pitch=lerp(.04,-.178,lift)*(1-drop)
  bearing.rotation.set(pitch,lerp(.47,.075,swing),0,'YXZ')
  return drop
}

// Integral of a smoothstep speed ramp. The platter reaches full speed
// before touchdown and travels the same angle regardless of frame rate.
function integratedSpeed(cue){
  const ramp=.43
  if(cue>=ramp)return cue-ramp/2
  const t=cue/ramp
  return ramp*t*t*t*(1-t/2)
}

export function turntableMotion(hifi,onContact){
  const bearing=hifi.getObjectByName('Pivô do braço')
  const rotor=hifi.getObjectByName('Prato giratório')
  const shadow=hifi.getObjectByName('Sombra da agulha')
  let cue=0
  // Reverse the same sequence when unloading, including mid-swing. Return
  // only the time still available to lift the LP after the arm has parked.
  return function advance(disc,dt,playing,reduced){
    const duration=playing?startDuration:parkDuration
    const before=cue
    cue=reduced?Number(playing):clamp(cue+(playing?dt:-dt)/duration,0,1)
    const spare=Math.max(0,dt-Math.abs(cue-before)*duration)
    shadow.material.opacity=.68*pose(bearing,cue)
    // Emit only the two edges. The same clock drives the stylus and audio,
    // including reversals, missed frames and instant reduced-motion swaps.
    if(before<1&&cue===1)onContact?.(disc.userData.album)
    if(before===1&&cue<1)onContact?.(null)
    if(!reduced){
      const rampTime=Math.abs(integratedSpeed(cue)-integratedSpeed(before))*duration
      const angle=radiansPerMs*(rampTime+(playing?spare:0))
      rotor.rotation.y=(rotor.rotation.y-angle)%tau
      disc.rotation.z=(disc.rotation.z-angle)%tau
    }
    return cue===0?spare:0
  }
}
