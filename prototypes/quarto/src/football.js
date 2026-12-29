import * as T from 'three'
import { canvasMap } from './surfaces.js'

const { PI, sin, cos } = Math
export const ballRadius = .21
export const ballStart = [-2.461,ballRadius,3.07]
const cell = 256
const printRadius = 117

// An icosahedron seen along one of its vertices. Cutting each edge in
// thirds leaves a hexagon per face and a pentagon around each old vertex.
function panels() {
  const north = new T.Vector3(0,0,1)
  const south = new T.Vector3(0,0,-1)
  const ring = sign => Array.from({length:5},(_,i)=>{
    const angle = (i*2 + (sign === 1 ? 0 : 1))*PI/5 + 1.11
    return new T.Vector3(2*cos(angle),2*sin(angle),sign).normalize()
  })
  const near = ring(1), far = ring(-1)
  const result = []
  const cut = (a,b) => a.clone().lerp(b,1/3).normalize()
  function hex(a,b,c) {
    result.push([cut(a,b),cut(b,a),cut(b,c),cut(c,b),cut(c,a),cut(a,c)])
  }
  function pent(a,neighbors) {
    result.push(neighbors.map(b=>cut(a,b)))
  }
  pent(north,near)
  pent(south,[...far].reverse())
  for(let i=0;i<5;i++){
    const next=(i+1)%5, prev=(i+4)%5
    hex(north,near[i],near[next])
    hex(near[i],far[i],near[next])
    hex(near[next],far[i],far[next])
    hex(south,far[next],far[i])
    pent(near[i],[north,near[prev],far[prev],far[i],near[next]])
    pent(far[i],[near[i],far[prev],south,far[next],near[next]])
  }
  return result
}

// Distance out to the seam, leather recess and occlusion. The last ring
// of both adjoining panels lands on the exact same spherical edge.
const profile = [
  [.25,0,1],[.5,.0002,1],[.72,.00045,.99],[.86,.00075,.97],
  [.92,.00095,.9],[.96,.00135,.73],[.982,.0021,.44],[1,.0044,.065]
]

export function footballGeometry() {
  const vertices=[], colors=[], uv=[], indices=[]
  const black=new T.Color(0x292424), ivory=new T.Color(0xefe0cb)
  const steps=8
  for(const corners of panels()){
    const sides=corners.length
    const center=corners.reduce((sum,p)=>sum.add(p),new T.Vector3()).divideScalar(sides)
    const valve=sides===6 && center.z>.7 && center.x>0 && center.y>0
    const tile=sides===5 ? 0 : valve ? 2 : 1
    const color=sides===5 ? black : ivory
    const origin=vertices.length/3
    const perimeter=sides*steps
    function vertex(p,u,v,depth,tone){
      p.normalize().multiplyScalar(ballRadius-depth)
      vertices.push(p.x,p.y,p.z)
      colors.push(color.r*tone,color.g*tone,color.b*tone)
      uv.push((tile+.5+u*printRadius/cell)/3,.5+v*printRadius/cell)
    }
    vertex(center.clone(),0,0,0,1)
    for(const [fraction,depth,tone] of profile){
      const start=vertices.length/3
      for(let i=0;i<perimeter;i++){
        const side=Math.floor(i/steps), along=(i%steps)/steps
        const edge=corners[side].clone().lerp(corners[(side+1)%sides],along)
        const a=2*PI*side/sides, b=2*PI*(side+1)/sides
        const u=fraction*((1-along)*cos(a)+along*cos(b))
        const v=fraction*((1-along)*sin(a)+along*sin(b))
        vertex(edge.lerp(center,1-fraction),u,v,depth,tone)
        const j=start+i, k=start+(i+1)%perimeter
        if(start===origin+1) indices.push(origin,j,k)
        else indices.push(j-perimeter,j,k, j-perimeter,k,k-perimeter)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.rotateX(.07).rotateY(.80)
  // The seams are recessed. Fit the resting panel to the floor without
  // baking a flat spot into the leather that would rotate with the ball.
  geo.computeBoundingBox()
  const scale=-ballRadius/geo.boundingBox.min.y
  geo.scale(scale,scale,scale)
  geo.computeVertexNormals()
  return geo
}

// Each panel uses one of three small leather swatches. One of the white
// hexagons holds the valve. The same grain also drives the bump map.
function leatherMap() {
  return canvasMap(3*cell,cell,(c,w,h,r)=>{
    const pixels=c.createImageData(w,h)
    for(let i=0;i<pixels.data.length;i+=4){
      const grain=223+32*r()
      pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=grain
      pixels.data[i+3]=255
    }
    c.putImageData(pixels,0,0)
    for(let i=0;i<1300;i++){
      c.fillStyle='rgba(94,67,50,'+(.04+.19*r())+')'
      c.beginPath()
      c.ellipse(w*r(),h*r(),.45+1.65*r(),.45+.82*r(),PI*r(),0,2*PI)
      c.fill()
    }
    for(let tile=0;tile<3;tile++){
      const sides=tile===0 ? 5 : 6
      c.save()
      c.translate((tile+.5)*cell,cell/2)
      c.rotate(PI/sides)
      const offset=printRadius*.947
      const span=offset*sin(PI/sides)
      for(let side=0;side<sides;side++){
        c.save()
        c.translate(offset*cos(PI/sides),-span)
        for(let i=0;i<8;i++){
          const y=(i+.5)*span/4
          c.fillStyle='rgba(46,28,18,.62)'
          c.beginPath()
          c.ellipse(0,y,1.7,1.35,0,0,2*PI)
          c.fill()
          c.fillStyle='rgba(112,75,54,.39)'
          c.fillRect(.6,y-.7,5,1.4)
        }
        c.restore()
        c.rotate(2*PI/sides)
      }
      c.restore()
    }
    for(const [size,fill] of [[8,'#947f6b'],[6,'#423630'],[2.7,'#0e0c0b']]){
      c.fillStyle=fill
      c.beginPath()
      c.arc(2.5*cell,cell/2,size,0,2*PI)
      c.fill()
    }
  })
}

export function makeBall({scene,group,shade,mat,mesh}){
  const ball=group(scene,...ballStart)
  ball.name='Bola de futebol'
  const shadow=group(scene,ball.position.x,0,ball.position.z)
  const soft=shade(shadow,.024,.003,.012,.638,.544,.74)
  const contact=shade(shadow,0,.005,0,.335,.318,.92)
  const leather=mat(0xffffff,.54,0,leatherMap())
  leather.vertexColors=true
  leather.bumpMap=leather.map
  leather.bumpScale=.18
  // Ground occlusion stays at the bottom as the stitched panels rotate.
  leather.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      float height = (modelMatrix * vec4(position, 1.)).y;
      vColor.rgb *= .32 + .68 * smoothstep(0., .12, height);
    `)
  }
  const shell=mesh(ball,footballGeometry(),leather,0,0,0)
  shell.userData.movable=true
  function placeShadow(surface=0){
    const lift=Math.max(0,ball.position.y-ballRadius-surface)
    shadow.position.set(ball.position.x,surface,ball.position.z)
    shadow.scale.setScalar(1+lift*.75)
    soft.material.opacity=.74/(1+4*lift)
    contact.material.opacity=.92*Math.exp(-lift*17)
  }
  return {ball,shell,placeShadow}
}
