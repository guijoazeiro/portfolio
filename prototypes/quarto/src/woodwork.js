import * as T from 'three'
import { canvasMap } from './surfaces.js'

const {sin,cos}=Math

// Cut drawer fronts from a single board. The grain continues across
// the reveal, with the side panels running vertically instead.
export function veneer() {
  return canvasMap(512,512,(c,w,h,r)=>{
    c.fillStyle='#a06039'
    c.fillRect(0,0,w,h)
    for(let i=0;i<3100;i++){
      const y=r()*h, x=r()*730-220, length=22+r()*485
      c.lineWidth=i<150 ? 3+r()*11 : .3+r()*1.1
      c.strokeStyle=r()<.49?'rgba(53,18,12,.12)':'rgba(248,182,109,.105)'
      c.beginPath()
      for(let j=0;j<=20;j++){
        const u=x+j*length/20
        const v=y+4*sin(u*.014+y*.039)+2*sin(u*.027+y*.073)
          + 12*cos((y-315)*.02)*Math.exp(-(((u-210)/115)**2))
        c.lineTo(u,v+r()*.7)
      }
      c.stroke()
    }
  })
}

export function drawerFace(bottom, height=.29, halfWidth=.292, uvScale=1.37) {
  const face = new T.Shape()
  face.moveTo(-halfWidth,0)
  face.lineTo(halfWidth,0)
  face.lineTo(halfWidth,height)
  face.lineTo(.112,height)
  face.bezierCurveTo(.088,height,.106,height-.039,.067,height-.039)
  face.lineTo(-.067,height-.039)
  face.bezierCurveTo(-.106,height-.039,-.088,height,-.112,height)
  face.lineTo(-halfWidth,height)
  face.closePath()
  const geo=new T.ExtrudeGeometry(face,{
    depth:.028,bevelThickness:.005,bevelSize:.004,bevelSegments:3,curveSegments:8
  })
  const {position,normal,uv}=geo.attributes
  const tones=[]
  for(let i=0;i<position.count;i++){
    uv.setXY(i,.5+position.getX(i)*(.438/halfWidth),(position.getY(i)+bottom)*uvScale)
    // The top bevel sits in the shadow of the board above it.
    const value=.89-.805*Math.max(0,normal.getY(i))**2
    tones.push(value,value,value)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(tones,3))
  return geo
}
