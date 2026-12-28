import * as T from 'three'

// Each successive [inset, depth] pair traces the cross-section of the
// moulding. Joining the four runs at equal insets gives 45° mitres.
export function moulding(w,h,profile){
  const positions=[],coords=[],indices=[]
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
  for(let side=0;side<4;side++){
    let distance=0
    for(let i=1;i<profile.length;i++){
      const [a,z0]=profile[i-1], [b,z1]=profile[i]
      const length=Math.hypot(b-a,z1-z0)
      const start=positions.length/3
      for(const [corner,d,z,v] of [[side,a,z0,0],[side+1,a,z0,0],[side+1,b,z1,length],[side,b,z1,length]]){
        const [sx,sy]=corners[corner%4]
        const x=sx*(w/2-d), y=sy*(h/2-d)
        positions.push(x,y,z)
        coords.push(.5+(side%2?y:x)*.52,.02+side*.25+distance+v)
      }
      indices.push(start,start+1,start+2,start,start+2,start+3)
      distance+=length
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}
