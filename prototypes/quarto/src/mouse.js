import * as T from 'three'

const {sin,cos,pow,PI}=Math
const smooth=T.MathUtils.smoothstep

// One profile for the rubber grip, palm rest and both click paddles.
// t runs from the nose to the palm. a runs across the arch of each slice.
function profile(t,a,lift=0){
  const arch=sin(PI*t)
  const waist=Math.exp(-(((t-.43)/.16)**2))
  const radius=pow(arch,.58)*(.066+.01*t-.009*waist+lift)
  const crown=.077*pow(arch,.79)*(.69+.51*t)
  return [
    radius*sin(a),
    .01+crown*pow(cos(a),.7)+lift*cos(a),
    -(.121+lift)*cos(PI*t)
  ]
}

function surface(cols,rows,point){
  const geometry=new T.PlaneGeometry(1,1,cols,rows)
  const {position,uv}=geometry.attributes
  for(let i=0;i<position.count;i++){
    position.setXYZ(i,...point(uv.getX(i),1-uv.getY(i)))
  }
  geometry.computeVertexNormals()
  return geometry
}

// Return the edges to the inner shell, leaving thin dark panel seams.
function edge(u,v){
  return .0038*smooth(Math.min(u,v,1-u,1-v),0,.067)
}

function housing(ctx,mouse){
  const grip=ctx.mat(0x151519,.82)
  const polymer=ctx.mat(0x27282b,.47,.08)
  const seam=a=>.479+.064*Math.abs(a)
  const shell=surface(44,56,(u,t)=>profile(t,(u-.5)*PI))
  ctx.mesh(mouse,shell,grip,0,0,0)
  const palm=surface(40,28,(u,v)=>{
    const a=(u-.5)*2.41
    const t=T.MathUtils.lerp(seam(a)+.007,1,v)
    return profile(t,a,edge(u,v))
  })
  ctx.mesh(mouse,palm,polymer,0,0,0)
  for(const side of [-1,1]){
    const paddle=surface(18,32,(u,v)=>{
      const s=side<0?1-u:u
      const t=v*(seam(s*1.205)-.006)
      // Widen the centre split around the rubber wheel.
      const slot=.027+.178*smooth(t,.202,.244)*(1-smooth(t,.396,.435))
      const a=side*T.MathUtils.lerp(slot,1.205,s)
      return profile(t,a,edge(u,v))
    })
    ctx.mesh(mouse,paddle,polymer,0,0,0)
    for(const z of [-.026,.009]){
      ctx.box(mouse,ctx.black,side*.059,.038,z,.012,.012,.031,.004)
    }
  }
  // The flat sole follows the grip at its widest point.
  const outline=new T.Shape()
  for(const side of [1,-1])for(let i=0;i<=44;i++){
    const [x,,z]=profile(side===1?i/44:1-i/44,side*PI/2)
    if(!i&&side===1)outline.moveTo(x,z)
    else outline.lineTo(x,z)
  }
  outline.closePath()
  const sole=new T.ExtrudeGeometry(outline,{depth:.009,bevelEnabled:false})
  sole.rotateX(PI/2)
  ctx.mesh(mouse,sole,ctx.ink,0,.01,0)
  for(const z of [-.059,.059]){
    ctx.cylinder(mouse,ctx.ink,0,.001,z,.035,.002)
  }
}

function wheel(ctx,mouse){
  const wheel=ctx.group(mouse,0,.059,-.061)
  const rubber=ctx.mat(0x101014,.8)
  const trim=ctx.mat(0x76777a,.35,.46)
  ctx.cylinder(wheel,rubber,0,0,0,.021,.017).rotation.z=PI/2
  for(const x of [-.008,.008]){
    ctx.cylinder(wheel,trim,x,0,0,.0212,.002).rotation.z=PI/2
  }
  for(let i=0;i<20;i++){
    const a=i*PI/10
    const tread=ctx.box(wheel,ctx.iron,0,.021*cos(a),.021*sin(a),.013,.002,.003)
    tread.rotation.x=a
  }
  ctx.box(mouse,ctx.ink,0,.088,.009,.014,.007,.021,.003).rotation.x=-.076
}

export function makeMouse(ctx,desk,padTop){
  const mouse=ctx.group(desk,.441,padTop,.281)
  mouse.name='Mouse sem fio'
  mouse.rotation.y=.09
  ctx.shade(mouse,0,.0005,0,.26,.382,.91)
  housing(ctx,mouse)
  wheel(ctx,mouse)
}
