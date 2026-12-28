import * as T from 'three'
import { windowOpening } from './walls.js'
import { makeSunbeams } from './sunbeams.js'

const {lerp,smoothstep}=T.MathUtils

function source(parent,light,name,x,y,z){
  light.name=name
  light.position.set(x,y,z)
  parent.add(light)
  return light
}

function point(parent,name,color,power,range,x,y,z,decay=1.7){
  return source(parent,new T.PointLight(color,power,range,decay),name,x,y,z)
}

function downlight(parent,name,color,power,range,angle,penumbra,position,target){
  const light=new T.SpotLight(color,power,range,angle,penumbra,1.55)
  light.target.position.set(...target)
  parent.add(light.target)
  return source(parent,light,name,...position)
}

function directional(scene,name,color,position,resolution){
  const light=source(scene,new T.DirectionalLight(color,0),name,...position)
  light.castShadow=true
  Object.assign(light.shadow.camera,{left:-5.8,right:5.8,top:5.8,bottom:-5.8,near:.2,far:22})
  light.shadow.mapSize.set(resolution,resolution)
  light.shadow.normalBias=.009
  light.shadow.bias=-.00018
  return light
}

// The shades cut off the light above the bulbs. Lower intensity indirect
// sources stand in for light scattered by the wood and the bed linen.
function practicals(lamp,hifi){
  const lights=[
    downlight(lamp,'Abajur',0xffb655,3.25,2.55,1.32,.34,
      [.015,.445,0],[.055,0,-.06]),
    point(lamp,'Reflexo da cabeceira',0xff943f,1.83,3.65,.23,.51,-.22),
    point(lamp,'Luz nos travesseiros',0xffc27b,1.57,3.3,.85,1.02,-.96,1.29),
    downlight(hifi,'Luminária dos discos',0xffb55d,4.55,3.4,1.24,.24,
      [0,3.005,.033],[0,1.18,-.075]),
    point(hifi,'Reflexo da estante',0xff994c,1.45,2.9,0,2.36,.49,1.35),
    point(hifi,'Reflexo da madeira',0xffb363,6.5,4.35,.12,1.65,1.30,1.55)
  ]
  return lights.map(light=>[light,light.intensity])
}

function tint(target,dayColor){
  const night=target.clone(),day=new T.Color(dayColor)
  return t=>target.lerpColors(night,day,t)
}

// At grazing angles the sun can turn the whole parquet reflection white.
// Compress only the specular peak, retaining the grain and emissive LCD text.
function softenReflections(material,limit){
  material.onBeforeCompile=shader=>{
    shader.uniforms.reflectionLimit={value:limit}
    shader.fragmentShader='uniform float reflectionLimit;\n'+shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec3 spec = reflectedLight.directSpecular;
       float peak = max(spec.r, max(spec.g, spec.b));
       reflectedLight.directSpecular *= reflectionLimit / (reflectionLimit + peak);`
    )
  }
}

export function daylightRig({scene,box,view,bulb,lamp,hifi,desk}){
  const sky=new T.HemisphereLight(0xb3c6ff,0xbe8168,0)
  sky.name='Luz ambiente'
  scene.add(sky)
  const key=directional(scene,'Luz difusa',0xffdec0,[4.4,8,3.7],2048)
  const sun=directional(scene,'Sol',0xffdfaa,[-9.5,5.05,-4.25],1536)
  const beams=makeSunbeams(sun)
  scene.add(beams)
  // The roof of the cutaway is open. Extend the exterior walls in the
  // shadow pass so the direct sun can only enter through the actual panes.
  const blocker=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide})
  box(scene,blocker,-3.64,7,0,.1,6,6.68).castShadow=true
  box(scene,blocker,0,7,-3.25,7.46,6,.1).castShadow=true

  // Recess the sky source outside the reveal to spread light across all
  // nine panes. The wall itself faces away from it and stays in shade.
  const windowFill=point(scene,'Luz da janela',0x659aff,0,7.3,
    windowOpening.x-1,windowOpening.y+.41,windowOpening.z,1.77)
  // Use a virtual source under the floor so the bounce lights the furniture
  // from below without leaving a specular hotspot on the boards themselves.
  const bounce=point(scene,'Luz refletida nos tacos',0xffd39e,0,7.4,1.1,-.61,.96,1.36)
  const monitors=point(desk,'Luz das telas',0x85baff,0,3.2,-.362,1.63,-.24,1.12)
  const lamps=practicals(lamp,hifi)
  const rim=hifi.getObjectByName('Aro da luminária').material
  const glows=[],screens=[]
  scene.traverse(obj=>{
    if(obj.isSprite)glows.push([obj.material,obj.material.opacity])
    if(obj.name==='Piso de tacos')softenReflections(obj.material,.13)
    if(obj.name==='LCD'){
      softenReflections(obj.material,.022)
      screens.push(obj.material)
    }
  })
  const colors=[
    tint(sky.color,0xd3eaff),tint(sky.groundColor,0xf5c994),
    tint(key.color,0xfff7ec),tint(windowFill.color,0xc4e3ff),tint(bulb.color,0xa6927b)
  ]
  return value=>{
    const t=T.MathUtils.clamp(value,0,1)
    const daylight=smoothstep(t,.11,1)
    const warm=1-smoothstep(t,.03,.82)
    view.uniforms.daylight.value=t
    colors.forEach(apply=>apply(t))
    sky.intensity=lerp(.81,2.38,t)
    key.intensity=lerp(1.03,1.54,t)
    sun.intensity=8.45*daylight
    beams.visible=daylight>0
    beams.material.opacity=.013*daylight
    windowFill.intensity=lerp(13,28,t)
    bounce.intensity=6.5*daylight
    monitors.intensity=lerp(.99,.17,t)
    rim.emissiveIntensity=.88*warm
    for(const screen of screens)screen.emissiveIntensity=lerp(1.37,.95,t)
    for(const [light,intensity] of lamps)light.intensity=intensity*warm
    for(const [glow,opacity] of glows)glow.opacity=opacity*warm
  }
}
