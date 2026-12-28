import { windowOpening } from './walls.js'
import { moulding } from './moulding.js'
import { canvasMap } from './surfaces.js'
import { backdrop, windowGlass, windowView } from './windowView.js'

const {width,height}=windowOpening
const jamb=.054
const halfWidth=width/2-jamb, halfHeight=height/2-jamb
const stile=.456, lower=-.795, upper=.819
const bar=.048
const sash=.036, track=.03, clearance=.003

// Local +X runs towards the desk and +Z points into the bedroom.
// The centre sash sits on the inner track, in front of the fixed panes.
export function paneLayout(){
  const xs=[-halfWidth,-stile-bar/2,-stile+bar/2,stile-bar/2,stile+bar/2,halfWidth]
  const ys=[-halfHeight,lower-bar/2,lower+bar/2,upper-bar/2,upper+bar/2,halfHeight]
  const panes=[]
  for(let row=0;row<3;row++)for(let col=0;col<3;col++){
    const x=col*2,y=row*2
    const sliding=row===1&&col===1
    panes.push({
      x:(xs[x]+xs[x+1])/2,y:(ys[y]+ys[y+1])/2,
      w:xs[x+1]-xs[x],
      h:sliding ? upper-lower-track-2*(sash+clearance) : ys[y+1]-ys[y],
      sliding
    })
  }
  return panes
}

function sill(ctx,win){
  const stone=canvasMap(1024,128,(c,w,h,r)=>{
    c.fillStyle='#555459'
    c.fillRect(0,0,w,h)
    for(let n=0;n<18000;n++){
      c.fillStyle=r()<.48?'#fff9e737':'#16131776'
      c.fillRect(w*r(),h*r(),.45+r()*1.55,.48+r())
    }
  })
  const slab=ctx.mat(0xffffff,.55,.025,stone)
  const y=-height/2+.011
  ctx.box(win,slab,0,y,.064,width+.114,.049,.278,.007)
  ctx.box(win,ctx.ink,0,y-.027,.126,width+.065,.009,.106,.003)
  const falloff=canvasMap(1,64,(c,w,h)=>{
    const fade=c.createLinearGradient(0,0,0,h)
    fade.addColorStop(0,'#000b')
    fade.addColorStop(.28,'#0005')
    fade.addColorStop(1,'#0000')
    c.fillStyle=fade
    c.fillRect(0,0,w,h)
  })
  const shadow=ctx.flat(0x000000,falloff)
  shadow.transparent=true
  shadow.depthWrite=false
  ctx.panel(win,shadow,0,y-.079,.094,width+.068,.116)
}

function latch(ctx,win,metal){
  const {box,group,ink,mat,cylinder,rod}=ctx
  const lock=group(win,stile-.013,-.175,.079)
  lock.name='Fecho da janela'
  const nickel=mat(0xa19d91,.34,.54)
  box(lock,ink,0,0,.003,.041,.267,.009,.004)
  box(lock,metal,0,0,.009,.037,.261,.009,.004)
  for(const side of [-1,1]){
    const y=side*.112
    cylinder(lock,nickel,0,y,.014,.005,.002).rotation.x=Math.PI/2
    box(lock,ink,0,y,.015,.006,.001,.001).rotation.z=side*.54
    box(lock,metal,0,side*.084,.036,.025,.026,.057,.006)
  }
  box(lock,metal,0,0,.064,.027,.193,.028,.009)
  box(lock,nickel,0,.003,.078,.01,.143,.001,.0005)
  // The keeper wraps around the sash and seats on the fixed stile behind it.
  box(lock,metal,.027,.06,-.057,.027,.065,.004,.001)
  box(lock,ink,.034,.06,-.017,.014,.054,.084,.003)
  rod(lock,nickel,[.017,.062,.018],[.034,.062,.018],.006)
}

export function makeWindow(ctx,room,landscape){
  const {box,group,mat,mesh,ink,panel}=ctx
  const win=group(room,windowOpening.x,windowOpening.y,windowOpening.z)
  win.name='Janela'
  win.rotation.y=Math.PI/2
  const view=windowView(landscape)
  // Keep the original panorama at precisely the same position in both modes.
  panel(win,view,0,0,backdrop.z,backdrop.width,backdrop.height)
  const glass=windowGlass(view,windowOpening)
  const metal=mat(0x32343b,.41,.46)
  const anodised=mat(0x23262b,.49,.38)
  const gasket=mat(0x111319,.82)
  const rail=mat(0x63656a,.32,.56)

  // Outer extrusion with a stepped inner lip, sealed against the reveal.
  mesh(win,moulding(width,height,[
    [0,-.046],[0,.047],[.004,.052],[.033,.052],
    [.038,.047],[.038,.03],[.05,.03],[jamb,.026],[jamb,-.046]
  ]),anodised,0,0,0)
  for(const side of [-1,1]){
    box(win,metal,side*stile,0,-.011,bar,2*halfHeight,.064,.003)
    box(win,ink,side*stile,0,.022,.008,2*halfHeight,.004)
  }
  for(const y of [lower,upper]){
    const side=y===lower?1:-1
    box(win,anodised,0,y,-.01,halfWidth*2,bar,.069,.003)
    box(win,metal,0,y,.057,halfWidth*2,track,.069,.004)
    for(const z of [.036,.082]){
      box(win,rail,0,y+side*.019,z,halfWidth*2,.01,.006,.002)
    }
    for(const x of [-1.26,-.62,.62,1.26]){
      box(win,ink,x,y,.091,.065,.008,.003,.0015)
    }
  }

  for(const {x,y,w,h,sliding} of paneLayout()){
    const depth=sliding ? .05 : 0
    if(sliding){
      mesh(win,moulding(w+2*sash,h+2*sash,[
        [0,.024],[0,.074],[.004,.079],[sash-.004,.079],[sash,.075],[sash,.05]
      ]),metal,x,y,0)
    }
    mesh(win,moulding(w,h,[
      [0,.021],[.005,.021],[.012,.012],[.012,0]
    ]),gasket,x,y,depth)
    panel(win,glass,x,y,depth,w,h)
  }
  latch(ctx,win,metal)
  sill(ctx,win)
  return view
}
