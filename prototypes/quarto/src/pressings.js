import * as T from 'three'

// Registration of the visible paper label in each product photo, in pixels.
// The origin is the spindle hole, which is off-centre in the oblique shots.
export const albums=[
  {
    id:'racionais',title:'Sobrevivendo no Inferno',artist:'Racionais MC’s',
    file:'sobrevivendo-no-inferno.jpg',beat:'Asfalto',song:'Jorge da Capadócia',
    label:{file:'sobrevivendo-no-inferno.webp',center:[561,315],radius:[145,117],angle:-.60,perspective:.08,black:.145}
  },
  {
    id:'jay-z',title:'Reasonable Doubt',artist:'Jay-Z',
    file:'reasonable-doubt.jpg',beat:'Esquina',song:'Dead Presidents II',
    label:{file:'reasonable-doubt.jpg',center:[611,393],radius:[399,377],angle:.014,perspective:.067,black:.045}
  },
  {
    id:'westside-gunn',title:'Pray for Paris',artist:'Westside Gunn',
    file:'pray-for-paris.jpg',beat:'Moldura',song:'327',
    label:{file:'pray-for-paris.jpg',center:[377,604],radius:[99,99],rightEdge:455}
  }
]

export function paperGeometry(label,image){
  const {center,radius,angle=0,perspective=0,rightEdge=image.width}=label
  const geometry=new T.RingGeometry(.011,.102,96,12)
  const uv=geometry.attributes.uv
  const sin=Math.sin(angle),cos=Math.cos(angle)
  for(let i=0;i<uv.count;i++){
    const x=2*uv.getX(i)-1,y=1-2*uv.getY(i)
    const u=x*cos-y*sin,v=x*sin+y*cos
    const scale=1/(1-perspective*v)
    // The sleeve obscures the blank right margin in the Daupe mockup.
    const px=Math.min(rightEdge,center[0]+u*radius[0]*scale)
    const py=center[1]+v*radius[1]*scale
    uv.setXY(i,px/image.width,1-py/image.height)
  }
  return geometry
}

export function paperMaterial(map,label){
  const paper=new T.MeshStandardMaterial({map,roughness:.86})
  // The two photographed monochrome pressings have different ambient
  // light and white balance. Leave the gold ink on the Daupe artwork intact.
  if(label.black!==undefined){
    paper.onBeforeCompile=shader=>{
      shader.uniforms.paperBlack={value:label.black}
      shader.fragmentShader='uniform float paperBlack;\n'+shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         float value = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722));
         float ink = clamp((value-paperBlack)/(.9-paperBlack), 0., 1.);
         diffuseColor.rgb = mix(vec3(.014,.013,.015),vec3(.95,.94,.91),ink);`
      )
    }
  }
  return paper
}
