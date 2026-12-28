import * as T from 'three'
import { windowOpening } from './walls.js'
import { paneLayout } from './windowFrame.js'

// Sample the volume of air lit through the nine panes in one mesh. The
// depth test hides each layer behind the furniture, even as the camera
// moves. Use a soft edge so individual sections don't show in silhouette.
export function makeSunbeams(sun){
  const vertices=[],colors=[],indices=[]
  const ray=sun.target.position.clone().sub(sun.position)
  const panes=paneLayout()
  const count=22
  const steps=[-1,-.55,.55,1]
  for(let layer=0;layer<count;layer++){
    const dx=.16+layer*.205
    const drop=dx*ray.y/ray.x
    const falloff=(1-layer/count)**1.5
    for(const {x,y,w,h} of panes){
      const center=windowOpening.y+y+drop
      if(center+h/2<=0)continue
      const start=vertices.length/3
      for(const v of steps)for(const u of steps){
        const height=Math.max(0,center+v*(h/2+.046))
        const lit=Math.abs(u)<1&&Math.abs(v)<1
        vertices.push(windowOpening.x+dx,height,windowOpening.z-x-u*(w/2+.056)+dx*ray.z/ray.x)
        colors.push(1,1,1,lit ? falloff*T.MathUtils.smoothstep(height,0,1.25) : 0)
      }
      for(let row=0;row<3;row++)for(let col=0;col<3;col++){
        const n=start+4*row+col
        indices.push(n,n+1,n+4,n+4,n+1,n+5)
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  geometry.setIndex(indices)
  const material=new T.MeshBasicMaterial({
    color:0xffebc6,vertexColors:true,transparent:true,opacity:0,depthWrite:false,toneMapped:false
  })
  const beams=new T.Mesh(geometry,material)
  beams.name='Raios de sol'
  return beams
}
