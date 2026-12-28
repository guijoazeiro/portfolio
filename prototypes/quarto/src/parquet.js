import * as T from 'three'
import { randomSequence } from './surfaces.js'

const width=7.45,depth=6.65
const columns=12,rows=11
const trim=.105
const block=(depth-trim)/rows
const xStart=width/2-trim-columns*block

// Work from the two exposed edges. The wider cut at the left is hidden
// under the wall and skirting, so each visible block stays square.
export function parquetLayout(){
  const boards=[]
  for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
    const alongZ=(i+j)%2===1
    for(let k=0;k<4;k++){
      const offset=(k+.5)/4
      const x=xStart+block*(i+(alongZ ? offset : .5))
      const z=-depth/2+block*(j+(alongZ ? .5 : offset))
      boards.push({x,z,length:block,breadth:block/4,alongZ})
    }
  }
  // Longer matching pieces finish the sawn edge of the diorama.
  const left=xStart+width/2
  for(let i=0;i<4;i++){
    const z=-depth/2+(i+.5)*(depth-trim)/4
    boards.push({x:-width/2+left/2,z,length:(depth-trim)/4,breadth:left,alongZ:true,edge:true})
    boards.push({x:(width-trim)/2,z,length:(depth-trim)/4,breadth:trim,alongZ:true,edge:true})
    boards.push({x:-width/2+(i+.5)*width/4,z:(depth-trim)/2,length:width/4,breadth:trim,alongZ:false,edge:true})
  }
  return boards
}

const stripCount=16,stripWidth=1024,stripHeight=128

// A board uses a different part of a long sawn strip. Turn the texture with
// each group and keep its ends away from adjacent strips in the mipmaps.
export function parquetGeometry(boards){
  const positions=[],normals=[],uv=[],colors=[],indices=[]
  const random=randomSequence(467)
  const corners=[[-1,-1],[-1,1],[1,1],[1,-1]]
  // The feet and contact shadows in the room use y=0. Cut the bevel
  // below that plane. A darkened recess closes the seam between pieces.
  const profile=[
    [0,-.012,.19,.32],
    [0,-.0019,.2,.24],
    [.0015,-.00046,.74,.13],
    [.0026,0,1,0]
  ]
  for(const {x,z,length,breadth,alongZ,edge} of boards){
    const first=positions.length/3
    const tone=edge ? .72+.09*random() : .57+.27*(random()+random())
    const tint=random()-.5
    const strip=Math.floor(random()*stripCount)
    const span=edge ? .96 : .36+.12*random()
    const u0=span/2+.015+(1-span-.03)*random()
    const v0=.42+.16*random()
    const direction=random()<.5?-1:1
    const halfX=(alongZ?breadth:length)/2
    const halfZ=(alongZ?length:breadth)/2
    for(const [inset,y,occlusion,slope] of profile){
      for(const [sx,sz] of corners){
        const dx=sx*(halfX-inset),dz=sz*(halfZ-inset)
        const u=(alongZ?dz:dx)/length,v=(alongZ?dx:dz)/breadth
        positions.push(x+dx,y,z+dz)
        normals.push(sx*slope,Math.sqrt(1-2*slope*slope),sz*slope)
        uv.push(u0+u*span*direction,(strip+v0+v*.78)/stripCount)
        const light=tone*occlusion
        colors.push(light*(1+.055*tint),light*(1-.09*tint),light*(1-.2*tint))
      }
    }
    for(let row=0;row<profile.length-1;row++){
      for(let i=0;i<4;i++){
        const a=first+row*4+i, b=first+row*4+(i+1)%4
        indices.push(a,b,b+4,a,b+4,a+4)
      }
    }
    const top=first+4*(profile.length-1)
    indices.push(top,top+1,top+2,top,top+2,top+3)
  }
  const geometry=new T.BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  return geometry
}

// Long grain follows the axis of the log. Some strips pass near the core,
// where growth rings form wider arches instead of straight parallel lines.
export function woodMaps(){
  const random=randomSequence(1741)
  const noise=Float32Array.from({length:4096},()=>2*random()-1)
  function sample(p){
    const i=Math.floor(p),t=p-i
    const a=noise[i&4095],b=noise[(i+1)&4095]
    return a+(b-a)*t*t*(3-2*t)
  }
  const height=stripHeight*stripCount
  const wood=new Uint8ClampedArray(4*height*stripWidth)
  const finish=new Uint8ClampedArray(wood.length)
  for(let strip=0;strip<stripCount;strip++){
    const seed=strip*147
    const core=strip%3===0?14+random()*100:-245+random()*220
    const drift=(random()-.5)*.06
    const period=6+random()*6
    const gloss=117+random()*26
    for(let x=0;x<stripWidth;x++){
      const wave=sample(seed+x/169)*4+sample(seed+x/61)*1.4+sample(seed+x/13)*.22
      const depth=62+17*sample(seed+17+x/273)+drift*x
      const center=core+drift*(x-512)+wave
      for(let row=0;row<stripHeight;row++){
        const y=row-center
        const radius=Math.sqrt(y*y+depth*depth)
        const grain=radius+sample(seed+radius*.042)*2.5+.19*sample(x/17+y/12)
        const rings=grain/period+.29*sample(grain*.112+seed)
        const annual=rings-Math.floor(rings)
        const band=sample(grain*.154+seed)
        const thread=sample(grain*1.38+seed)+.55*sample(y*1.87+seed+x*.009)
        const pores=Math.max(0,sample(Math.floor(grain*2.02)*53+x/9)-.58)
        const latewood=Math.max(0,1-7*Math.abs(annual-.81))
        const fibre=6*thread+8*(random()-.5)-43*pores
        const shade=10*band+7*sample(grain*.043+seed+35)-15*latewood+fibre
        const i=4*((strip*stripHeight+row)*stripWidth+x)
        wood[i]=146+shade
        wood[i+1]=96+.83*shade
        wood[i+2]=64+.64*shade
        wood[i+3]=255
        // Height in red and roughness in green share one linear texture.
        finish[i]=128+2.6*fibre-19*latewood
        finish[i+1]=gloss-1.28*shade
        finish[i+3]=255
      }
    }
  }
  function texture(bytes){
    const map=new T.DataTexture(new Uint8Array(bytes.buffer),stripWidth,height)
    map.generateMipmaps=true
    map.minFilter=T.LinearMipmapLinearFilter
    map.magFilter=T.LinearFilter
    map.anisotropy=8
    map.needsUpdate=true
    return map
  }
  const map=texture(wood)
  map.colorSpace=T.SRGBColorSpace
  return {map,finish:texture(finish)}
}

export function makeParquet(ctx,room){
  const {map,finish}=woodMaps()
  const material=new T.MeshStandardMaterial({
    map,vertexColors:true,bumpMap:finish,bumpScale:.17,roughnessMap:finish
  })
  const floor=ctx.mesh(room,parquetGeometry(parquetLayout()),material,0,0,0,false)
  floor.name='Piso de tacos'
}
