import * as T from 'three'
import { canvasMap } from './surfaces.js'

const { sin, cos, PI, abs, sqrt, max, min } = Math
const vec = (x,y,z) => new T.Vector3(x,y,z)

// Sample the straight runs as well as the corners: a long edge can then
// follow the bend of the backrest or the rolled front of the cushion.
function outline(width, height, radius, steps = 10) {
  const a=width/2, b=height/2, r=min(radius,a,b)
  const corners=[[a-r,b-r],[-a+r,b-r],[-a+r,-b+r],[a-r,-b+r]]
  const points=[]
  for(let i=0;i<4;i++){
    const [x,y]=corners[i], [nx,ny]=corners[(i+1)%4]
    const end=(i+1)*PI/2
    for(let j=0;j<6;j++){
      const t=(i+j/6)*PI/2
      points.push([x+r*cos(t),y+r*sin(t)])
    }
    for(let j=0;j<steps;j++){
      points.push([x+(nx-x)*j/steps+r*cos(end),y+(ny-y)*j/steps+r*sin(end)])
    }
  }
  return points
}

// Stitch equal-length contours. A rim wraps back to its inner edge,
// while solid parts are capped at the two ends.
function loft(rings, closed=false) {
  const vertices=[], uv=[], indices=[]
  const n=rings[0].length, count=rings.length
  for(let i=0;i<count;i++){
    for(let j=0;j<n;j++){
      const p=rings[i][j]
      vertices.push(p.x,p.y,p.z)
      uv.push(p.x+.5,p.z+.5)
      if(i===count-1 && !closed)continue
      const a=i*n+j, b=((i+1)%count)*n+j
      const c=b-j+(j+1)%n, d=a-j+(j+1)%n
      indices.push(a,b,c,a,c,d)
    }
  }
  if(!closed){
    const last=(count-1)*n
    for(let j=1;j<n-1;j++)indices.push(0,j,j+1,last,last+j+1,last+j)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

// Sweep a rounded, tapered section along the arm brackets and five feet.
function rail(path,axis,width,depth,taper=1) {
  const curve=new T.CatmullRomCurve3(path.map(p=>vec(...p)))
  const profile=outline(width,depth,min(width,depth)*.28,1)
  const rings=curve.getPoints(14).map((p,i)=>{
    const t=i/14, tangent=curve.getTangent(t)
    const normal=axis.clone().cross(tangent).normalize()
    const across=tangent.cross(normal)
    const k=1+(taper-1)*t
    return profile.map(([x,y])=>p.clone().addScaledVector(across,x*k).addScaledVector(normal,y*k))
  })
  return loft(rings)
}

function netting() {
  // Staggered openings and a fine warp. Mipmaps preserve the average
  // transparency of the weave when the entire room is in view.
  return canvasMap(384,512,(c,w,h)=>{
    c.fillStyle='#bcbcbc'
    c.fillRect(0,0,w,h)
    for(let x=0;x<w;x+=6){
      c.fillStyle='#666'
      c.fillRect(x,0,2,h)
      c.fillStyle='#e6e6e6'
      c.fillRect(x+2,0,1,h)
    }
    for(let y=0;y<h;y+=8){
      c.fillStyle='#444'
      c.fillRect(0,y,w,1)
      c.fillStyle='#eee'
      c.fillRect(0,y+1,w,1)
    }
    c.globalCompositeOperation='destination-out'
    c.beginPath()
    for(let y=4;y<h;y+=8)for(let x=0;x<=w;x+=12){
      const u=x+(y%16===4?0:6)
      c.moveTo(u+3.9,y)
      c.ellipse(u,y+.6,3.9,2.46,0,0,2*PI)
    }
    c.fill()
  })
}

// One deformation for the woven panel, its binding and the moulded shell.
// The narrower waist curves forward at the lumbar support.
function backPoint(x,y,offset=0) {
  const t=y+.5
  const width=.777+.23*T.MathUtils.smoothstep(t,.03,.84)
  const z=.422+.132*t-.097*Math.exp(-(((t-.258)/.203)**2))-.081*(x/.385)**2
  return vec(x*width,1.109+y,z+offset)
}

function backrest(ctx,chair,m) {
  const {mesh,box,oval,mat}=ctx
  const rim=profile=>loft(profile.map(([s,z])=>
    outline(.654+2*s,.902+2*s,.068+s,18).map(([x,y])=>backPoint(x,y,z))
  ),true)
  mesh(chair,rim([
    [0,-.019],[0,.012],[.004,.024],[.014,.03],[.038,.03],[.049,.025],
    [.054,.014],[.054,-.02],[.048,-.029],[.038,-.033],[.011,-.032],[.003,-.027]
  ]),m.frame,0,0,0)
  mesh(chair,rim([[-.009,-.007],[-.009,.007],[-.004,.012],[.004,.012],[.004,-.008]]),m.rubber,0,0,0)

  const net=new T.PlaneGeometry(1,1,36,54)
  const {position}=net.attributes
  for(let i=0;i<position.count;i++){
    const y=position.getY(i)*.904
    const end=max(0,abs(y)-.383)
    const half=.26+sqrt(max(0,.069**2-end**2))
    const p=backPoint(position.getX(i)*half*2,y)
    position.setXYZ(i,p.x,p.y,p.z)
  }
  net.computeVertexNormals()
  const weave=mat(0x49474c,.87,0,netting())
  Object.assign(weave,{side:T.DoubleSide,transparent:true,opacity:.93,depthWrite:false,forceSinglePass:true})
  mesh(chair,net,weave,0,0,0,false)

  // A bowed lumbar band rides just behind the mesh on two side pivots.
  const band=[]
  for(let j=-4;j<=4;j++) band.push(backPoint(.088*j,-.224,.072).toArray())
  mesh(chair,rail(band,vec(0,1,0),.099,.039),m.trim,0,0,0)
  for(const s of [-1,1]){
    const p=backPoint(s*.35,-.224,.066)
    oval(chair,m.frame,p.x,p.y,p.z,.05,.065,.048)
    oval(chair,m.hinge,p.x,p.y,p.z+.043,.019,.019,.007)
    const bracket=rail([
      [s*.116,.498,.063],[s*.155,.488,.32],[s*.212,.529,.463],
      [s*.238,.62,.481],[p.x,p.y,p.z]
    ],vec(1,0,0),.094,.048,.81)
    mesh(chair,bracket,m.frame,0,0,0)
  }
  const hub=backPoint(0,-.224,.093)
  box(chair,m.frame,0,hub.y,hub.z,.211,.116,.033,.016)
  oval(chair,m.hinge,0,hub.y,hub.z+.018,.062,.024,.006)
  oval(chair,m.rubber,0,hub.y,hub.z+.022,.055,.018,.006)
}

function cushion(ctx,chair,m) {
  // A dished textile top with a soft front edge and raised side bolsters.
  function section(scale,y) {
    return outline(.802*scale,.748*scale,.147*scale,14).map(([x,z])=>{
      const edge=(x/.401)**2
      const front=T.MathUtils.smoothstep(-z,.181,.382)
      return vec(x*(.96-.09*z),y+.042*edge-.042*front+.013*(z/.374)**2,z-.032)
    })
  }
  const shell=loft([[.36,.519],[.76,.521],[.895,.53],[.965,.562],[.966,.59],[.8,.593]].map(([s,y])=>section(s,y)))
  ctx.mesh(chair,shell,m.trim,0,0,0)
  const pad=loft([
    [.63,.576],[.913,.573],[.977,.586],[1,.611],[.997,.642],[.981,.663],
    [.938,.68],[.868,.689],[.69,.693],[.47,.69],[.21,.684]
  ].map(([s,y])=>section(s,y)))
  ctx.mesh(chair,pad,ctx.charcoal,0,0,0)
  const edge=new T.CatmullRomCurve3(section(1,.609),true)
  ctx.mesh(chair,new T.TubeGeometry(edge,112,.0046,6,true),m.piping,0,0,0,false)
}

function armrests(ctx,chair,m) {
  const {mesh,box,cylinder,group}=ctx
  const pad=loft([
    [.6,-.035],[.84,-.034],[.98,-.023],[1,.002],[.96,.021],[.79,.033],[.38,.036]
  ].map(([scale,y])=>outline(.145*scale,.42*scale,.064*scale)
    .map(([x,z])=>vec(x,y+.014*(z/.21)**2,z))))
  for(const side of [-1,1]){
    const arm=group(chair,side*.444,0,.012)
    mesh(arm,rail([
      [-side*.222,.535,.073],[-side*.083,.528,.073],[-side*.031,.576,.06],
      [0,.743,.026]
    ],vec(0,0,1),.121,.057,.86),m.frame,0,0,0)
    const slider=box(arm,m.hinge,0,.775,.015,.042,.145,.077,.009)
    slider.rotation.x=-.18
    box(arm,m.frame,0,.842,0,.082,.055,.276,.019)
    box(arm,m.trim,side*.043,.824,.022,.021,.032,.096,.009)
    mesh(arm,pad,m.pad,0,.899,0)
    cylinder(arm,m.rubber,0,.864,0,.048,.021)
  }
}

function mechanism(ctx,chair,m) {
  const {box,cylinder,rod}=ctx
  box(chair,m.frame,0,.493,.003,.373,.083,.387,.03)
  box(chair,m.rubber,0,.451,.046,.226,.062,.21,.025)
  // Tilt tension knob and height lever tucked beneath the right edge.
  cylinder(chair,m.rubber,0,.427,-.128,.068,.07)
  cylinder(chair,m.trim,0,.4,-.128,.07,.015)
  rod(chair,m.hinge,[.16,.482,.035],[.333,.439,.066],.012)
  box(chair,m.frame,.354,.438,.041,.061,.036,.136,.014).rotation.y=-.23
  cylinder(chair,m.hinge,0,.386,0,.037,.123)
  cylinder(chair,m.trim,0,.26,0,.056,.177)
  cylinder(chair,m.rubber,0,.341,0,.061,.024)
  cylinder(chair,m.frame,0,.201,0,.093,.086,.101)
  cylinder(chair,m.trim,0,.131,0,.051,.102)
}

function wheelbase(ctx,chair,m) {
  const {mesh,group,shade,cylinder}=ctx
  const spoke=rail([[0,.203,.042],[0,.197,.156],[0,.157,.357],[0,.126,.514]],
    vec(1,0,0),.109,.071,.6)
  const tyre=new T.LatheGeometry([
    [0,-.016],[.04,-.016],[.049,-.013],[.052,-.008],
    [.052,.009],[.049,.014],[.041,.016],[0,.016]
  ].map(([r,y])=>new T.Vector2(r,y)),24)
  const turns=[.23,-.71,.48,1.02,-.31]
  shade(chair,0,.007,0,1.73,1.65,.54)
  shade(chair,0,.009,0,.958,.903,.51)
  for(let i=0;i<5;i++){
    const leg=group(chair)
    leg.rotation.y=.12+i*PI*.4
    mesh(leg,spoke,m.frame,0,0,0)
    const wheel=group(leg,0,0,.511)
    wheel.rotation.y=turns[i]
    cylinder(wheel,m.frame,0,.118,0,.034,.052)
    cylinder(wheel,m.hinge,0,.092,0,.017,.042)
    ctx.rod(wheel,m.trim,[0,.094,0],[0,.052,.026],.019)
    for(const side of [-1,1]){
      mesh(wheel,tyre,m.rubber,side*.026,.052,.026).rotation.z=PI/2
      cylinder(wheel,m.trim,side*.042,.052,.026,.033,.006).rotation.z=PI/2
      cylinder(wheel,m.hinge,side*.046,.052,.026,.012,.004).rotation.z=PI/2
    }
    shade(wheel,0,.005,.026,.217,.208,.89)
  }
}

export function makeChair(ctx) {
  const {scene,group,mat}=ctx
  const chair=group(scene,-.985,0,-1.296)
  chair.name='Cadeira do setup'
  chair.rotation.y=-.205
  const materials={
    frame:mat(0x29292e,.42,.21), trim:mat(0x383840,.48,.25),
    rubber:mat(0x16161b,.77), hinge:mat(0x77747a,.33,.67),
    pad:mat(0x35353c,.58), piping:mat(0x242329,.86)
  }
  wheelbase(ctx,chair,materials)
  mechanism(ctx,chair,materials)
  cushion(ctx,chair,materials)
  armrests(ctx,chair,materials)
  backrest(ctx,chair,materials)
}
