import * as T from 'three'
import { canvasMap, randomSequence } from './surfaces.js'

const cornerX=-3.55,cornerZ=-3.16
const thickness=.18,height=4
const backLength=7.28,leftLength=6.49
// Continue the two cutaway sides at the edge of the parquet.
export const roomBounds={left:cornerX,right:cornerX+backLength,back:cornerZ,front:cornerZ+leftLength,height}
// Coordinates on the left wall, measured from the inside corner.
const opening={start:.23,end:3.10,bottom:.66,top:3.73}
export const windowOpening={
  x:cornerX-.092,y:(opening.bottom+opening.top)/2,z:cornerZ+(opening.start+opening.end)/2,
  width:opening.end-opening.start,height:opening.top-opening.bottom
}
const baseHeight=.158
export const interiorLayer=1

// Layer periodic noise at different scales. The coarse layers vary the
// colour very slightly while the finest layer gives the paint its stipple.
function paintMap(){
  const size=512,random=randomSequence(713)
  const field=new Float32Array(size*size)
  for(const [count,amount] of [[4,3.4],[16,2.4],[64,2.5],[256,5.5]]){
    const samples=Float32Array.from({length:count*count},()=>amount*(random()*2-1))
    const step=size/count
    for(let j=0;j<size;j++){
      const row=Math.floor(j/step),next=(row+1)%count
      const v=j/step-row
      for(let i=0;i<size;i++){
        const x=Math.floor(i/step),x1=(x+1)%count,u=i/step-x
        const a=samples[row*count+x]*(1-u)+samples[row*count+x1]*u
        const b=samples[next*count+x]*(1-u)+samples[next*count+x1]*u
        field[j*size+i]+=a*(1-v)+b*v
      }
    }
  }
  const bytes=new Uint8Array(size*size*4)
  for(let i=0;i<field.length;i++){
    const value=226+field[i]+(random()-.5)*21
    bytes[4*i]=bytes[4*i+1]=bytes[4*i+2]=value
    bytes[4*i+3]=255
  }
  const texture=new T.DataTexture(bytes,size,size)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.colorSpace=T.SRGBColorSpace
  texture.generateMipmaps=true
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.anisotropy=4
  texture.needsUpdate=true
  return texture
}

// Both walls use the same local coordinates [run, height, projection].
// Mirroring the axes for the window wall also reverses the triangle winding.
function profileMesh(left){
  const positions=[],colors=[],uv=[],indices=[]
  function quad(a,b,c,d){
    const n=positions.length/3
    for(const [u,y,p,light=1] of [a,b,c,d]){
      positions.push(cornerX+(left?p:u),y,cornerZ+(left?u:p))
      colors.push(light,light,light)
      uv.push((u+p)*.65,(y+p)*.65)
    }
    if(left)indices.push(n,n+2,n+1,n,n+3,n+2)
    else indices.push(n,n+1,n+2,n,n+2,n+3)
  }
  function build(){
    const geo=new T.BufferGeometry()
    geo.setIndex(indices)
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.computeVertexNormals()
    return geo
  }
  return {quad,build}
}

export function wallGeometry(left){
  const {quad,build}=profileMesh(left)
  const length=left?leftLength:backLength
  const {start,end,bottom,top}=opening
  const lip=.007
  const run=length-lip,high=height-lip
  const columns=[0,.025,.095,start,.49,.9,end,run]
  const levels=[0,baseHeight,baseHeight+.015,.24,.45,bottom,top,high]
  // Baked falloff in the inside corner and above the skirting. Keeping the
  // same world-space texture across the header and sill avoids panel seams.
  function face(u,y){
    const corner=1-.34*Math.exp(-u/.135)-.12*Math.exp(-u/.48)
    const foot=1-.33*Math.exp(-Math.max(0,y-baseHeight)/.028)-.09*Math.exp(-y/.32)
    return [u,y,0,corner*foot]
  }
  for(let i=1;i<columns.length;i++)for(let j=1;j<levels.length;j++){
    const x=columns[i-1],x1=columns[i],y=levels[j-1],y1=levels[j]
    if(left&&x>=start&&x1<=end&&y===bottom)continue
    quad(face(x,y),face(x1,y),face(x1,y1),face(x,y1))
    const back=(u,v)=>[u===0?-thickness:u,v,-thickness]
    quad(back(x,y),back(x,y1),back(x1,y1),back(x1,y))
  }
  function join(a,b){
    for(let i=1;i<a.length;i++)quad(a[i-1],b[i-1],b[i],a[i])
  }
  // The top and exposed end have a softened edge. The top caps meet
  // diagonally at the corner instead of two overlapping horizontal faces.
  const rim=(p,edge)=>[
    [length-edge,0,p],[length-edge,height-edge,p],[p,height-edge,p]
  ]
  join(rim(0,lip),rim(-lip,0))
  join(rim(-lip,0),rim(lip-thickness,0))
  join(rim(lip-thickness,0),rim(-thickness,lip))
  if(left){
    const jamb=(p,inset,light)=>[
      [start+inset,bottom+inset,p,light],[start+inset,top-inset,p,light],
      [end-inset,top-inset,p,light],[end-inset,bottom+inset,p,light],
      [start+inset,bottom+inset,p,light]
    ]
    join(jamb(0,0,1),jamb(-lip,lip,.95))
    join(jamb(-lip,lip,.95),jamb(-.055,lip,.51))
    join(jamb(-.055,lip,.51),jamb(-thickness,0,.68))
  }
  return build()
}

// Projection, height and local shading of the satin finish. The recessed
// line below the rounded top catches the light from the side.
const section=[
  [0,0,.26],[.029,0,.26],[.029,.006,.32],[.034,.009,.65],
  [.035,.012,.82],[.035,.117,1],[.034,.119,.91],[.029,.121,.48],
  [.029,.128,.43],[.034,.13,.95],[.035,.132,1],[.035,.148,1],
  [.034,.152,1],[.031,.156,1],[.027,baseHeight,1],[.007,baseHeight,.84],
  [0,baseHeight,.47]
]

export function skirtingGeometry(left){
  const {quad,build}=profileMesh(left)
  const length=(left?leftLength:backLength)-.01
  // Start each run at its own projection for a flush 45-degree joint.
  const cuts=[0,.1,.4,length]
  for(let i=1;i<section.length;i++){
    const [d,y,tone]=section[i-1],[d1,y1,tone1]=section[i]
    for(let j=1;j<cuts.length;j++){
      const a=cuts[j-1],b=cuts[j]
      const shade=a===0 ? .55 : a===.1 ? .86 : 1
      const next=b===.1 ? .86 : 1
      quad([a||d,y,d,tone*shade],[b,y,d,tone*next],
        [b,y1,d1,tone1*next],[a||d1,y1,d1,tone1*shade])
    }
    if(y1>y)quad([length,y,d,tone],[length,y,0,tone],[length,y1,0,tone1],[length,y1,d1,tone1])
  }
  return build()
}

export function makeWalls(ctx,room){
  const paint=paintMap()
  const plaster=new T.MeshStandardMaterial({
    color:0x535254,roughness:.95,map:paint,bumpMap:paint,bumpScale:.22,vertexColors:true
  })
  // The outer face blocks the sun even right at the skirting, where the
  // shadow bias would otherwise let light through the inside face.
  plaster.shadowSide=T.DoubleSide
  // Only the camera inside the record corner sees these inward-facing
  // surfaces. Leave the cutaway, room picking and shadow map untouched.
  const inside=profileMesh(false)
  const x=backLength-.012,y=height-.012
  for(const [near,far,shade] of [[0,.16,.58],[.16,leftLength,1]]){
    inside.quad([x,0,near,shade*.7],[x,0,far,.7],[x,y,far],[x,y,near,shade])
    inside.quad([0,y,near,shade],[x,y,near,shade],[x,y,far],[0,y,far])
  }
  ctx.mesh(room,inside.build(),plaster,0,0,0,false).layers.set(interiorLayer)
  const enamel=new T.MeshStandardMaterial({
    color:0x333134,roughness:.48,bumpMap:paint,bumpScale:.045,vertexColors:true
  })
  const falloff=canvasMap(1,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    for(const [t,a] of [[0,.84],[.035,.56],[.16,.3],[.43,.13],[1,0]]){
      g.addColorStop(t,'rgba(0,0,0,'+a+')')
    }
    c.fillStyle=g
    c.fillRect(0,0,w,h)
  })
  const shadow=ctx.flat(0x000000,falloff)
  shadow.transparent=true
  shadow.depthWrite=false
  for(const left of [false,true]){
    const side=left?'da janela':'do setup'
    ctx.mesh(room,wallGeometry(left),plaster,0,0,0).name='Parede '+side
    ctx.mesh(room,skirtingGeometry(left),enamel,0,0,0).name='Rodapé '+side
    const span=(left?leftLength:backLength)-.04
    const u=.035+span/2,p=.035+.28
    const contact=ctx.panel(room,shadow,cornerX+(left?p:u),.003,cornerZ+(left?u:p),span,.56)
    contact.rotation.set(-Math.PI/2,0,left?Math.PI/2:0)
  }
}
