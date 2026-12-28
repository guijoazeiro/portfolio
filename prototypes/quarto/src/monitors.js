import * as T from 'three'
import { monitorMap } from './monitorScreens.js'

const width=.96
const bezelHeight=.572
const centerY=.519
const tilt=-.045
const angle=.24

function stand(ctx,frame){
  const {box,mesh,mat,ink,black,cylinder,shade}=ctx
  const alloy=mat(0x4b4c53,.36,.51)
  const graphite=mat(0x2b2c33,.47,.35)
  // A cast Y foot, slightly wider at the neck. Each toe has a rubber pad.
  const base=new T.Shape()
  base.moveTo(-.049,-.165)
  base.lineTo(.049,-.165)
  base.lineTo(.057,-.085)
  base.lineTo(.205,.092)
  base.quadraticCurveTo(.21,.105,.175,.11)
  base.lineTo(.028,-.003)
  base.quadraticCurveTo(0,-.024,-.028,-.003)
  base.lineTo(-.175,.11)
  base.quadraticCurveTo(-.21,.105,-.205,.092)
  base.lineTo(-.057,-.085)
  base.closePath()
  const foot=new T.ExtrudeGeometry(base,{
    depth:.018,bevelSize:.003,bevelThickness:.003,bevelSegments:2,curveSegments:5
  }).rotateX(Math.PI/2)
  mesh(frame,foot,graphite,0,.026,0)
  shade(frame,0,.001,-.041,.535,.384,.59)
  for(const [x,z] of [[-.181,.089],[.181,.089],[0,-.137]]){
    cylinder(frame,ink,x,.003,z,.015,.006)
    shade(frame,x,.0015,z,.12,.105,.84)
  }
  // Swivel collar and slotted upright for the display cable.
  cylinder(frame,black,0,.034,-.078,.057,.014)
  cylinder(frame,alloy,0,.044,-.078,.051,.009)
  const upright=ctx.group(frame,0,.046,-.078)
  upright.rotation.x=-.096
  for(const side of [-1,1]){
    box(upright,graphite,side*.035,.186,0,.025,.374,.051,.006)
  }
  box(upright,graphite,0,.033,0,.06,.066,.051,.005)
  box(upright,graphite,0,.253,0,.06,.241,.051,.005)
  box(upright,alloy,0,.412,.001,.069,.207,.037,.004)
  box(upright,ink,0,.247,.026,.047,.183,.004,.002)
  box(frame,black,0,centerY,-.092,.123,.122,.066,.013)
  cylinder(frame,alloy,0,centerY,-.124,.035,.143).rotation.z=Math.PI/2
  const cable=new T.CatmullRomCurve3([
    [.075,.369,-.055],[.074,.281,-.101],[0,.147,-.063],
    [0,.118,-.136],[0,.048,-.214],[0,.004,-.229]
  ].map(p=>new T.Vector3(...p)))
  mesh(frame,new T.TubeGeometry(cable,28,.008,7),ink,0,0,0)
  cylinder(frame,black,0,.003,-.229,.024,.006)
}

function casing(ctx,frame){
  const {box,black,ink,mat}=ctx
  const body=ctx.group(frame,0,centerY,0)
  body.rotation.x=tilt
  const satin=mat(0x313239,.37,.39)
  // Recessed backing, slim side band and a deeper electronics enclosure.
  box(body,black,0,0,-.005,width-.013,bezelHeight-.013,.044,.013)
  box(body,satin,0,.002,.01,width,bezelHeight-.004,.021,.008)
  box(body,ink,0,0,.021,width-.004,bezelHeight,.009,.004)
  box(body,black,0,-.062,-.034,.738,.361,.062,.029)
  box(body,satin,0,0,-.067,.158,.158,.019,.009)
  for(let i=-10;i<=10;i++)box(body,ink,i*.024,.073,-.065,.01,.047,.003)
  const chin=-bezelHeight/2+.016
  box(body,satin,0,chin,.026,width-.006,.032,.01,.004)
  box(body,ink,0,chin+.014,.031,width-.013,.002,.001)
  // A tiny cool-white power indicator, not a light source.
  box(body,ctx.led,.439,chin-.001,.0315,.014,.005,.002)
}

export function makeMonitors(ctx,desk,top){
  // The casings share geometry and materials. Only the three LCDs differ.
  const frame=new T.Group()
  stand(ctx,frame)
  casing(ctx,frame)
  const half=width/2
  const step=half*(1+Math.cos(angle))+.014
  for(let i=-1;i<=1;i++){
    const monitor=frame.clone()
    monitor.name='Monitor '+(i+2)
    monitor.position.set(-.362+i*step,top,-.235+Math.abs(i)*half*Math.sin(angle))
    monitor.rotation.y=-i*angle
    desk.add(monitor)
    const image=monitorMap(i+1)
    const lcd=ctx.mat(0x4b5365,.53,.04,image)
    lcd.emissive.set(0xffffff)
    lcd.emissiveMap=image
    lcd.emissiveIntensity=.92
    const display=ctx.panel(monitor,lcd,0,centerY+.012,.026,.936,.5265)
    display.rotation.x=tilt
    display.name='LCD'
  }
}
