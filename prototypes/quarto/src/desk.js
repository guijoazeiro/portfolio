import * as T from 'three'
import { drawerFace, veneer } from './woodwork.js'
import { canvasMap } from './surfaces.js'

export const top = 1.094
export const padTop = top+.013

// Long fibres run the length of the desktop. Map the narrow edges at the
// same scale as the top, so the grain doesn't collapse into a dark stripe.
function worktop(ctx,desk){
  const {box,mat}=ctx
  const grain=canvasMap(1536,384,(c,w,h,r)=>{
    c.fillStyle='#a86b45'
    c.fillRect(0,0,w,h)
    for(let j=0;j<4200;j++){
      const y=h*r(), x=w*r()-.43*w, length=(.08+.83*r())*w
      c.strokeStyle=r()<.5?'#57261419':'#ffcc8a19'
      c.lineWidth=j<120?3+8*r():.24+1.05*r()
      c.beginPath()
      for(let i=0;i<=24;i++){
        const u=x+i*length/24
        const v=y+3*Math.sin(.008*u+.051*y)+1.7*Math.cos(.019*u-.08*y)
          +11*Math.cos(.034*y)*Math.exp(-(((u-1030)/244)**2))
        c.lineTo(u,v+r()*.53)
      }
      c.stroke()
    }
  })
  const slab=box(desk,mat(0xffe9d9,.49,.025,grain),-.039,top-.043,0,4.262,.086,1.025,.015)
  const {position,normal,uv}=slab.geometry.attributes
  for(let i=0;i<position.count;i++){
    const x=position.getX(i), y=position.getY(i), z=position.getZ(i)
    if(Math.abs(normal.getZ(i))>.5)uv.setXY(i,.5+x/4.262,.57+y)
    if(Math.abs(normal.getX(i))>.5)uv.setXY(i,.6-z/4.262,.24+y)
  }
  box(desk,ctx.darkwood,-.039,.999,-.003,4.21,.025,.974,.009)
}

function pedestal(ctx,desk){
  const {group,mesh,mat,box,shade}=ctx
  const unit=group(desk,-1.727,0,-.009)
  const grain=veneer()
  const sides=mat(0xe2c3ad,.6,.025,grain)
  const front=mat(0xffe6ce,.57,.023,grain)
  front.vertexColors=true
  const recess=mat(0x231711,.91)
  shade(unit,0,.009,0,1.34,1.53,.83)
  shade(unit,0,.012,.11,1.1,1.16,.78)
  box(unit,recess,0,.04,0,.694,.08,.795,.008)
  box(unit,recess,0,.519,-.034,.702,.914,.855,.008)
  for(const x of [-.365,.365]){
    box(unit,sides,x,.514,.002,.037,.912,.944,.008).rotation.x=Math.PI/2
  }
  box(unit,sides,0,.071,0,.709,.031,.916,.004)
  box(unit,recess,0,.98,0,.748,.021,.88,.006)
  // A deeper bottom drawer, with a continuous cut and recessed finger pulls.
  for(const [y,h] of [[.099,.255],[.379,.179],[.583,.179],[.787,.179]]){
    const face=drawerFace(y,h,.335,.99)
    mesh(unit,face,front,0,y,.42)
    shade(unit,0,y+h-.021,.395,.383,.117,.87,'wall')
  }
}

function frame(ctx,desk){
  const {box,cylinder,shade,mat}=ctx
  const steel=mat(0x29282c,.46,.45)
  const x=1.991
  for(const z of [-.422,.422]){
    box(desk,steel,x,.511,z,.068,.893,.065,.006)
    cylinder(desk,ctx.ink,x,.012,z,.032,.024)
    shade(desk,x,.004,z,.256,.375,.7)
    box(desk,steel,.301,.955,z,3.349,.064,.045,.004)
  }
  for(const y of [.048,.959])box(desk,steel,x,y,0,.069,.056,.908,.006)
  shade(desk,x,.005,0,.419,1.31,.62)
  // Cable tray and its mounting tabs, tucked behind the open knee space.
  box(desk,steel,.26,.849,-.374,3.128,.019,.202,.005)
  box(desk,steel,.26,.876,-.28,3.128,.058,.014,.003)
  for(const sx of [-1.234,.26,1.752])box(desk,steel,sx,.92,-.421,.054,.148,.024,.004)
}

function pad(ctx,desk){
  const {box,mesh,mat}=ctx
  const x=-.034,z=.281
  box(desk,ctx.ink,x,top+.003,z,1.784,.006,.425,.003)
  const leather=ctx.fabric(0x403838)
  box(desk,leather,x,padTop-.004,z,1.782,.008,.423,.004)
  const line=new T.Shape()
  const a=.874,b=.196,r=.018
  line.moveTo(-a+r,-b)
  line.lineTo(a-r,-b)
  line.quadraticCurveTo(a,-b,a,-b+r)
  line.lineTo(a,b-r)
  line.quadraticCurveTo(a,b,a-r,b)
  line.lineTo(-a+r,b)
  line.quadraticCurveTo(-a,b,-a,b-r)
  line.lineTo(-a,-b+r)
  line.quadraticCurveTo(-a,-b,-a+r,-b)
  const stitch=new T.TubeGeometry(lineToPath(line),200,.0021,4,true)
  mesh(desk,stitch,mat(0x70594a),x,padTop,z,false)
}

function lineToPath(shape){
  const path=new T.CurvePath()
  const points=shape.getPoints(8).map(p=>new T.Vector3(p.x,0,p.y))
  for(let i=1;i<points.length;i++)path.add(new T.LineCurve3(points[i-1],points[i]))
  return path
}

export function deskFurniture(ctx,desk){
  desk.name='Mesa do setup'
  ctx.shade(desk,0,.006,0,5.13,1.87,.65)
  worktop(ctx,desk)
  pedestal(ctx,desk)
  frame(ctx,desk)
  pad(ctx,desk)
}
