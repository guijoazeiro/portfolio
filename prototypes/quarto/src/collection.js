import * as T from 'three'
import { canvasMap, randomSequence } from './surfaces.js'

const palette=['#22232a','#a03724','#ede0c1','#32312b','#121315','#9c7958','#e3ccb1',
  '#272735','#676555','#de983b','#64302c','#35434e','#292523','#131314','#dfb58e','#a7a3a0']

// The last few jackets in each row lean together, pivoting on the bottom
// corner. Offset that row by the full tilt so it clears the upright LPs.
export function arrangeLPs(){
  const r=randomSequence(95)
  const rows=[]
  for(const side of [-1,1]){
    const angle=side===1 ? .19 : .115
    const count=side===1?32:36
    const firstTilted=count-(side===1?7:9)
    const widths=Array.from({length:count},()=>.012+r()**2*.018)
    const usable=.712-.684*Math.sin(angle)
    const scale=usable/widths.reduce((a,b)=>a+b,0)
    let x=-.356
    for(let i=0;i<count;i++){
      if(i===firstTilted)x+=.684*Math.sin(angle)
      const a=i>=firstTilted?angle:0
      const w=widths[i]*scale*Math.cos(a)-.0009
      const h=.657+.026*r()
      const mid=x+(w*Math.cos(a)-h*Math.sin(a))*.5
      rows.push({x:side*(.7845-mid),y:(h*Math.cos(a)+w*Math.sin(a))*.5,z:.024+r()*.028,
        angle:-side*a,w,h,color:palette[Math.floor(r()*palette.length)]})
      x+=widths[i]*scale
    }
  }
  return rows
}

function spines(rows){
  const pitch=28
  return canvasMap(rows.length*pitch,1024,(c,w,h,r)=>{
    rows.forEach(({color},i)=>{
      const x=i*pitch
      const bright=new T.Color(color).getHSL({}).l>.21
      const ink=bright?'#292227':'#e9d8b9'
      c.fillStyle=color
      c.fillRect(x,0,pitch,h)
      c.fillStyle=ink
      c.beginPath()
      c.arc(x+14,916,7,0,Math.PI*2)
      c.fill()
      c.save()
      c.translate(x+9,70+76*r())
      c.rotate(Math.PI*.5)
      c.font='bold 15px monospace'
      c.fillText('LP    '+String(i+1).padStart(3,'0'),0,0)
      c.fillText('STEREO    33 ⅓',600,0)
      for(let j=0;j<25;j++){
        if(r()<.2)continue
        c.fillRect(130+j*12,0,4+r()*5,6+r()*6)
      }
      c.restore()
      if(r()<.35)c.fillRect(x,60,pitch,22+r()*44)
      const bevel=c.createLinearGradient(x,0,x+pitch,0)
      bevel.addColorStop(0,'#000b')
      bevel.addColorStop(.28,'#ffffff20')
      bevel.addColorStop(.73,'#ffffff02')
      bevel.addColorStop(1,'#000a')
      c.fillStyle=bevel
      c.fillRect(x,0,pitch,h)
    })
    const occlusion=c.createLinearGradient(0,0,0,h)
    occlusion.addColorStop(0,'#10080597')
    occlusion.addColorStop(.28,'#10080513')
    occlusion.addColorStop(.75,'#10080503')
    occlusion.addColorStop(1,'#1008058f')
    c.fillStyle=occlusion
    c.fillRect(0,0,w,h)
  })
}

// One geometry and atlas for all the thin jackets, including their sides.
export function jackets(rows){
  const cube=new T.BoxGeometry()
  const {position,normal,uv}=cube.attributes
  const vertices=[],faces=[],normals=[],coords=[]
  for(const [i,row] of rows.entries()){
    const {x,y,z,w,h,angle}=row
    const ca=Math.cos(angle),sa=Math.sin(angle)
    for(const j of cube.index.array)faces.push(j+i*position.count)
    for(let j=0;j<position.count;j++){
      const u=position.getX(j)*w,v=position.getY(j)*h
      vertices.push(x+u*ca-v*sa,y+u*sa+v*ca,z+position.getZ(j)*h)
      const a=normal.getX(j),b=normal.getY(j),c=normal.getZ(j)
      normals.push(a*ca-b*sa,b*ca+a*sa,c)
      const tx=c===1 ? .03+.94*uv.getX(j) : .38
      coords.push((i+tx)/rows.length,c===1?uv.getY(j):.23)
    }
  }
  cube.dispose()
  const g=new T.BufferGeometry()
  g.setIndex(faces)
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  return g
}

function kraft(){
  return canvasMap(512,512,(c,w,h,r)=>{
    c.fillStyle='#ceb188'
    c.fillRect(0,0,w,h)
    for(let i=0;i<24000;i++){
      c.fillStyle=r()<.5?'#6e4c3824':'#fffcdc30'
      c.fillRect(r()*w,r()*h,r()*3,1)
    }
    c.strokeStyle=c.fillStyle='#433027'
    c.font='bold 18px sans-serif'
    c.fillText('STEREO',23,37)
    c.fillText('33 ⅓',446,37)
    for(let i=0;i<6;i++){
      c.lineWidth=2
      c.beginPath()
      c.arc(256,256,159+i*10,0,Math.PI*2)
      c.stroke()
    }
    c.fillStyle='#a13b20'
    c.fillRect(0,237,512,38)
  })
}

function facingRecord(ctx,bay,vinyl){
  const {box,mesh,mat,group}=ctx
  // A die-cut kraft sleeve facing out in the centre bin. The vinyl sticks
  // out of its open top, and is also visible through the circular cutout.
  const stack=group(bay,0,.001,.333)
  stack.rotation.x=-.09
  for(const [i,color] of [0x423c38,0x9d4527,0xe4ceb4,0x252123,0xb28952].entries()){
    const w=.674+i*.003
    box(stack,mat(color),0,w/2,-.052-i*.042,w,w,.039,.003)
  }
  box(stack,ctx.ink,0,.332,-.021,.664,.664,.016,.003)
  mesh(stack,new T.CircleGeometry(.316,96),vinyl,0,.416,-.007)
  mesh(stack,new T.CircleGeometry(.099,64),mat(0xc54525),0,.416,-.005)
  mesh(stack,new T.CircleGeometry(.011,20),ctx.ink,0,.416,-.004)
  const paper=new T.Shape()
  paper.moveTo(-.332,0)
  paper.lineTo(.332,0)
  paper.lineTo(.332,.664)
  paper.lineTo(-.332,.664)
  paper.closePath()
  const window=new T.Path()
  window.absarc(0,.332,.196,0,Math.PI*2,true)
  paper.holes.push(window)
  const front=new T.ShapeGeometry(paper,56)
  const {position,uv}=front.attributes
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/.664,position.getY(i)/.664)
  mesh(stack,front,mat(0xffffff,.87,0,kraft()),0,0,0)
}

export function makeCollection(ctx,hifi,base,vinyl){
  const bay=ctx.group(hifi,0,base,0)
  const rows=arrangeLPs()
  ctx.mesh(bay,jackets(rows),ctx.mat(0xffffff,.74,0,spines(rows)),0,0,0)
  facingRecord(ctx,bay,vinyl)
}
