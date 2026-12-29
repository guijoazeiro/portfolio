import * as T from 'three'
import { canvasMap } from './surfaces.js'
import { paperGeometry, paperMaterial } from './pressings.js'
import { mountArm, recordSurface } from './turntableMotion.js'

const tau=Math.PI*2
const plate=.172
const thickness=.006
const matTop=recordSurface-thickness-.0014

// Keep the grooves and paper label separate so the vinyl catches the light.
export function grooves(){
  return canvasMap(1024,1024,(c,w,h,r)=>{
    c.translate(w/2,h/2)
    c.fillStyle='#0e0e12'
    c.fillRect(-512,-512,1024,1024)
    const sheen=c.createConicGradient(-.29,0,0)
    for(const half of [0,.5]){
      for(const [at,value] of [[0,'#101014'],[.08,'#1c1d20'],[.135,'#505056'],
        [.15,'#35373b'],[.223,'#101014'],[.39,'#212126'],[.44,'#141418'],[.5,'#101014']]){
        sheen.addColorStop(half+at,value)
      }
    }
    c.fillStyle=sheen
    c.fillRect(-512,-512,1024,1024)
    function ring(radius,width,color){
      c.beginPath()
      c.arc(0,0,radius,0,tau)
      c.strokeStyle=color
      c.lineWidth=width
      c.stroke()
    }
    for(let i=204;i<502;i+=1.65){
      ring(i,.55+r(),r()<.55?'#00000090':'#e9e8ff1c')
    }
    for(const gap of [182,203,263,349,417,467,502,510]){
      ring(gap,3.1,'#060609c2')
      ring(gap-2,1.15,'#ababba75')
    }
  })
}

function makeDiscs(ctx,wheel,vinyl,pressings){
  // All three share the same spindle origin. The spindle itself stays on the deck.
  const seat=ctx.group(wheel,0,recordSurface-thickness/2,0)
  const grooves=new T.RingGeometry(.011,.312,128)
  const rim=new T.CylinderGeometry(.312,.312,thickness,128,1,true)
  for(const {album,print} of pressings){
    const disc=ctx.group(seat)
    disc.name='Vinil'
    disc.userData.album=album.id
    disc.rotation.x=-Math.PI/2
    disc.visible=false
    ctx.mesh(disc,rim,ctx.ink,0,0,0,false).rotation.x=Math.PI/2
    const paper=paperGeometry(album.label,print.image)
    const ink=paperMaterial(print,album.label)
    for(const side of [1,-1]){
      const flip=side===1?0:Math.PI
      ctx.mesh(disc,grooves,vinyl,0,0,side*thickness/2,false).rotation.y=flip
      ctx.mesh(disc,paper,ink,0,0,side*(thickness/2+.0005),false).rotation.y=flip
    }
    for(const part of disc.children)part.userData.movable=true
  }
}

function platter(ctx,deck,vinyl,pressings){
  const {group,mesh,cylinder,mat,silver,ink,shade}=ctx
  const wheel=group(deck,-.128,0,0)
  shade(wheel,0,plate+.001,0,.87,.87,.85)
  // Keep the spindle and the coordinate frame used for loading stationary.
  const rotor=group(wheel)
  rotor.name='Prato giratório'
  // The strobe dots wrap around the edge as a single band.
  const dots=canvasMap(2048,64,(c,w,h)=>{
    c.fillStyle='#212026'
    c.fillRect(0,0,w,h)
    for(let row=0;row<3;row++)for(let i=0;i<128;i++){
      c.fillStyle=row===1?'#e2dbcf':'#aba49c'
      c.fillRect(i*16+(row===1?2:4),row*20+6,row===1?12:8,11)
    }
  })
  for(const [y,r,h,m] of [[.184,.313,.022,ink],[.213,.325,.042,silver],
    [.241,.319,.014,ink],[.252,.312,.008,ink]]){
    mesh(rotor,new T.CylinderGeometry(r,r,h,128),m,0,y,0)
  }
  mesh(rotor,new T.CylinderGeometry(.3255,.3255,.032,128,1,true),mat(0xffffff,.41,.33,dots),0,.212,0)
  const rubber=mat(0x363437,.92)
  mesh(rotor,new T.RingGeometry(.011,.312,128),rubber,0,matTop+.0002,0,false).rotation.x=-Math.PI/2
  for(const radius of [.096,.108,.268,.28,.292,.304]){
    mesh(rotor,new T.TorusGeometry(radius,.0014,6,96),ink,0,matTop,0,false).rotation.x=Math.PI/2
  }
  for(const part of rotor.children)part.userData.movable=true
  makeDiscs(ctx,wheel,vinyl,pressings)
  cylinder(wheel,silver,0,.274,0,.01,.035)
  ctx.oval(wheel,silver,0,.291,0,.01,.004,.01)
}

function pickup(ctx,deck){
  const {box,cylinder,group,rod,mesh,silver,ink,iron,black,brass,mat}=ctx
  const alloy=mat(0xe3dfd5,.28,.43)
  ctx.shade(deck,.365,plate+.001,-.187,.346,.354,.8)
  ctx.shade(deck,.344,plate+.001,.065,.113,.124,.72)
  const pivot=group(deck,.365,plate,-.187)
  for(const [y,r,h,m] of [[.009,.129,.018,ink],[.026,.114,.021,iron],
    [.04,.106,.008,silver],[.061,.089,.038,black],[.095,.056,.043,iron],
    [.128,.043,.032,silver],[.152,.062,.022,black],[.168,.052,.011,alloy],
    [.175,.033,.006,iron]]){
    cylinder(pivot,m,0,y,0,r,h)
  }
  for(const s of [-1,1]){
    box(pivot,iron,.059*s,.112,0,.022,.095,.044,.007)
    cylinder(pivot,silver,.072*s,.13,0,.015,.01).rotation.z=Math.PI/2
  }
  const arm=mountArm(pivot)
  rod(arm,alloy,[0,.13,0],[.05,.13,-.143],.014)
  for(const [start,end,r,m] of [[.057,.075,.044,ink],[.075,.084,.046,silver],
    [.084,.128,.046,iron],[.128,.134,.044,alloy]]){
    rod(arm,m,[.35*start,.13,-start],[.35*end,.13,-end],r)
  }
  cylinder(pivot,ink,.078,.061,.068,.029,.047)
  cylinder(pivot,silver,.078,.087,.068,.028,.006)
  box(pivot,ink,.078,.091,.056,.004,.002,.018)
  const tube=new T.CatmullRomCurve3([
    [.365,.302,-.187],[.33,.306,-.094],[.259,.304,-.036],
    [.207,.302,.065],[.148,.297,.117]
  ].map(p=>new T.Vector3(...p).sub(pivot.position)))
  mesh(arm,new T.TubeGeometry(tube,48,.01,14,false),alloy,0,0,0)
  rod(arm,iron,[-.2,.125,.29],[-.237,.125,.319],.016)
  // Local +Z runs along the headshell, towards the needle.
  const head=group(arm,-.299,recordSurface-plate-.0005,.367)
  head.rotation.y=-.915
  box(head,black,0,.041,-.027,.044,.015,.108,.005)
  for(const x of [-.012,.012])cylinder(head,silver,x,.05,-.009,.004,.004)
  box(head,iron,0,.024,-.01,.033,.021,.046,.003)
  box(head,mat(0x9b3020),0,.012,.003,.033,.008,.02,.002)
  rod(head,silver,[0,.009,-.004],[0,.0005,0],.0019)
  rod(head,alloy,[.016,.043,-.005],[.044,.066,-.012],.0035)
  rod(head,alloy,[.044,.066,-.012],[.065,.066,-.021],.0035)
  // The room shadow map is baked once. Keep the moving pickup out of it.
  arm.traverse(part=>{
    if(!part.isMesh)return
    part.userData.movable=true
    part.castShadow=false
  })
  const contact=ctx.shade(deck,.09,recordSurface+.0004,.197,.067,.045,0)
  contact.name='Sombra da agulha'
  cylinder(deck,black,.344,.224,.065,.024,.104)
  box(deck,iron,.344,.272,.065,.071,.015,.025,.004)
  for(const x of [.316,.372])box(deck,black,x,.289,.065,.01,.036,.025,.004)
  rod(deck,brass,[.45,.218,-.14],[.48,.26,-.075],.004)
  rod(deck,ink,[.48,.26,-.075],[.49,.274,-.053],.009)
}

function faceplate(){
  return canvasMap(1716,1122,(c,w,h,r)=>{
    c.fillStyle='#aba9a5'
    c.fillRect(0,0,w,h)
    for(let i=0;i<4400;i++){
      c.fillStyle=r()<.5?'#fffbef29':'#2018131a'
      c.fillRect(r()*w-200,r()*h,80+550*r(),r())
    }
    c.translate(w/2,h/2)
    // Draw type in canvas pixels. Browsers round subpixel font sizes differently.
    c.fillStyle='#232126'
    c.textAlign='center'
    c.font='bold 21px sans-serif'
    c.fillText('START / STOP',-730,493)
    c.fillText('33',-525,493)
    c.fillText('45',-438,493)
    c.fillText('PITCH',711,3)
    c.font='bold 17px sans-serif'
    for(let k=-8;k<=8;k++){
      c.fillRect(643,246+k*24,k%4===0?-39:-20,3)
      if(k%4===0)c.fillText(String(Math.abs(k)),587,253+k*24)
    }
    c.font='bold 33px sans-serif'
    c.fillText('STEREO',-738,-458)
    c.font='bold 16px sans-serif'
    c.fillText('DIRECT DRIVE',-738,-429)
  })
}

function controls(ctx,deck){
  const {cylinder,box,flat,ink,iron,silver}=ctx
  const led=flat(0xff792d)
  ctx.shade(deck,-.487,plate+.001,.234,.177,.162,.8)
  ctx.shade(deck,-.497,plate+.001,.103,.136,.121,.7)
  cylinder(deck,ink,-.487,.178,.234,.063,.012)
  cylinder(deck,silver,-.487,.19,.234,.055,.017)
  cylinder(deck,iron,-.487,.20,.234,.044,.004)
  box(deck,led,-.487,.203,.234,.038,.003,.006)
  cylinder(deck,ink,-.497,.20,.103,.04,.056)
  cylinder(deck,silver,-.497,.229,.103,.037,.004)
  box(deck,led,-.479,.204,.15,.034,.009,.012)
  for(const x of [-.35,-.292]){
    box(deck,ink,x,.175,.288,.054,.006,.034,.003)
    box(deck,silver,x,.183,.288,.048,.011,.028,.003)
  }
  box(deck,led,-.35,.19,.288,.018,.003,.004)
  box(deck,iron,.474,.174,.165,.073,.004,.292,.002)
  box(deck,ink,.474,.178,.165,.011,.005,.28)
  box(deck,led,.44,.18,.165,.009,.006,.005)
  box(deck,ink,.474,.192,.165,.068,.027,.036,.005)
  box(deck,silver,.474,.206,.165,.059,.003,.003)
}

export function makeTurntable(ctx,hifi,top,wood,vinyl,pressings){
  const {group,cylinder,box,shade,black,ink,mat,panel}=ctx
  const deck=group(hifi,0,top,.035)
  deck.name='Toca-discos'
  shade(deck,0,.002,0,1.5,.954,.8)
  for(const x of [-.486,.486])for(const z of [-.298,.298]){
    shade(deck,x,.003,z,.233,.201,.86)
    cylinder(deck,ink,x,.017,z,.053,.034)
    cylinder(deck,ctx.silver,x,.036,z,.056,.008)
    cylinder(deck,black,x,.045,z,.06,.01)
  }
  box(deck,black,0,.061,0,1.14,.022,.746,.009)
  box(deck,wood,0,.112,0,1.162,.08,.762,.012)
  box(deck,ink,0,.154,0,1.152,.008,.754,.004)
  box(deck,ctx.silver,0,.165,0,1.144,.014,.748,.005)
  const print=mat(0xffffff,.44,.23,faceplate())
  panel(deck,print,0,plate+.0004,0,1.144,.748).rotation.x=-Math.PI/2
  platter(ctx,deck,vinyl,pressings)
  pickup(ctx,deck)
  controls(ctx,deck)
}
