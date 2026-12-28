import * as T from 'three'

const {PI,cos,sin,abs,pow}=Math
const arcRadius=.177
const cradleHeight=.938
const padding=.019
const hingeHeight=cradleHeight-arcRadius+padding

// Rounded sections follow a circular spine. The same centreline keeps the
// metal extensions aligned with the padded arch and the curved saddle.
function arch(from,to,offset,thickness,depth,soft=false){
  const steps=Math.max(6,Math.ceil((to-from)*30))
  const n=20,vertices=[],indices=[]
  const rounded=v=>Math.sign(v)*pow(abs(v),.54)
  for(let i=0;i<=steps;i++){
    const t=i/steps,a=from+(to-from)*t
    const scale=soft ? 1-.59*Math.pow(2*t-1,6) : 1
    for(let j=0;j<n;j++){
      const b=2*PI*j/n
      const radius=arcRadius+offset+thickness*.5*rounded(cos(b))*scale
      const z=depth*.5*rounded(sin(b))
      vertices.push(radius*sin(a),radius*cos(a),z)
      const p=i*n+j,q=i*n+(j+1)%n
      if(i<steps)indices.push(p,q,p+n,q,q+n,p+n)
    }
  }
  const end=steps*n
  for(let j=1;j<n-1;j++)indices.push(0,j+1,j,end,end+j,end+j+1)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

// Each profile runs from the outer face to the ear. Closing the section
// around an actual opening leaves the recessed fabric visible inside.
function ovalShell(profile,leather=false){
  const n=leather?160:64
  const vertices=[],indices=[]
  for(let i=0;i<profile.length;i++){
    const [x,ry,rz,weight=0]=profile[i]
    for(let j=0;j<n;j++){
      const a=2*PI*j/n
      const fold=a*27+1.5*sin(a*5)+.48*cos(a*13)+i*.077
      const wrinkle=weight*.0017*pow(.5+.5*sin(fold),4)*(.74+.25*cos(9*a))
      vertices.push(x+wrinkle,(ry-wrinkle)*cos(a),(rz-wrinkle)*sin(a))
      if(i===profile.length-1)continue
      const p=i*n+j,q=i*n+(j+1)%n
      if(ry>0)indices.push(p,p+n,q)
      if(profile[i+1][1]>0)indices.push(q,p+n,q+n)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function headband(ctx,phones,m){
  const {mesh,box,group}=ctx
  mesh(phones,arch(-1.25,1.25,.001,.014,.076),m.shell,0,0,0)
  mesh(phones,arch(-1.12,1.12,-.011,padding-.003,.069,true),m.hide,0,0,0).name='Forro do arco'
  // Rolled leather piping follows each long edge of the head pad.
  const binding=arch(-1.08,1.08,-.007,.0028,.0028)
  for(const sign of [-1,1]){
    mesh(phones,binding,m.welt,0,0,sign*.034)
    const slider=group(phones)
    if(sign<0)slider.rotation.y=PI
    mesh(slider,arch(1.17,1.51,.001,.007,.048),m.steel,0,0,0)
    mesh(slider,arch(1.1,1.26,0,.022,.079),m.shell,0,0,0)
    mesh(slider,arch(1.236,1.256,0,.023,.08),m.rim,0,0,0)
    for(let i=0;i<4;i++){
      const a=1.31+i*.038
      const mark=box(slider,m.ink,.182*sin(a),.182*cos(a),.013,.0013,.0007,.013)
      mark.rotation.z=-a
    }
    box(slider,m.shell,.181,.012,0,.032,.037,.055,.008)
    box(slider,m.steel,.187,-.003,0,.019,.024,.036,.005)
  }
}

function earcup(ctx,m){
  const cup=new T.Group()
  const {mesh,cylinder,box}=ctx
  const shell=(profile,material,soft=false)=>mesh(cup,ovalShell(profile,soft),material,0,0,0)
  // Matte outer panel, narrow brushed bevel and a recessed joint.
  shell([[.058,0,0],[.058,.005,.004],[.056,.054,.044],[.052,.071,.058],
    [.049,.077,.063],[.046,.078,.064]],m.panel)
  shell([[.046,.077,.063],[.046,.08,.066],[.044,.083,.069],[.041,.084,.07]],m.rim)
  shell([[.041,.083,.069],[.04,.089,.074],[.032,.1,.083],[.024,.104,.086],
    [.009,.106,.088],[.002,.104,.087],[-.001,.101,.084]],m.shell)
  shell([[.001,.101,.084],[0,.106,.088],[-.006,.106,.088],[-.009,.103,.086],
    [-.009,.005,.004],[-.009,0,0]],m.ink)
  const pad=shell([[-.007,.098,.081],[-.012,.106,.088,.15],[-.023,.113,.094,.44],
    [-.041,.114,.095,.56],[-.054,.112,.094,.73],[-.064,.105,.087,.88],
    [-.068,.095,.077,.66],[-.069,.084,.066,.45],[-.066,.073,.055,.66],
    [-.058,.066,.049,.89],[-.043,.063,.046,1],[-.02,.061,.045,.72],
    [-.008,.06,.044]],m.hide,true)
  pad.name='Almofada de couro'
  shell([[-.021,.112,.094],[-.022,.114,.095],[-.024,.114,.095],[-.025,.112,.094]],m.welt)
  const lining=shell([[-.009,.069,.052],[-.013,.06,.046],[-.016,.004,.003],[-.016,0,0]],m.cloth)
  const {position}=lining.geometry.attributes
  const uv=[]
  for(let i=0;i<position.count;i++)uv.push(.5+position.getZ(i)*2,.5+position.getY(i)*2)
  lining.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))

  // A fork wraps over the shell and meets both pivot pins.
  const fork=new T.CatmullRomCurve3([
    [0,0,-.096],[0,.059,-.088],[0,.099,-.061],[0,.12,0],
    [0,.099,.061],[0,.059,.088],[0,0,.096]
  ].map(p=>new T.Vector3(...p)))
  const yoke=new T.TubeGeometry(fork,44,.008,10)
  yoke.scale(1.45,1,1)
  mesh(cup,yoke,m.alloy,.015,0,0)
  for(const side of [-1,1]){
    cylinder(cup,m.shell,.015,0,side*.095,.018,.019).rotation.x=PI/2
    cylinder(cup,m.rim,.015,0,side*.105,.011,.002).rotation.x=PI/2
    cylinder(cup,m.ink,.015,0,side*.106,.006,.003).rotation.x=PI/2
  }
  box(cup,m.shell,.015,.12,0,.029,.025,.037,.007)
  return cup
}

export function makeHeadphones(ctx,desk){
  const m={
    shell:ctx.mat(0x303136,.48,.14),panel:ctx.mat(0x24262b,.52,.17),
    hide:ctx.mat(0x26252a,.51),welt:ctx.mat(0x444349,.56),
    alloy:ctx.mat(0x575961,.37,.55),steel:ctx.mat(0x91949a,.29,.65),
    rim:ctx.mat(0x777a82,.37,.49),ink:ctx.ink,cloth:ctx.fabric(0x16161a)
  }
  const hook=ctx.group(desk,1.41,0,.58)
  hook.name='Gancho do headphone'
  ctx.box(hook,m.shell,0,.984,-.144,.103,.02,.107,.006)
  ctx.box(hook,m.alloy,0,.949,-.136,.072,.065,.03,.006)
  ctx.box(hook,m.alloy,0,.918,-.037,.072,.018,.219,.006)
  ctx.box(hook,m.shell,0,.935,.066,.073,.044,.018,.007)
  const phones=ctx.group(hook,0,hingeHeight,0)
  phones.name='Headphone'
  phones.rotation.y=.105
  const saddle=ctx.mesh(hook,arch(-.19,.19,-padding-.006,.012,.09),m.ink,0,hingeHeight,0)
  saddle.name='Apoio do arco'
  saddle.rotation.y=phones.rotation.y
  headband(ctx,phones,m)
  const model=earcup(ctx,m)
  for(const side of [-1,1]){
    const cup=side===1?model:model.clone()
    cup.name=side===1?'Concha direita':'Concha esquerda'
    cup.position.set(side*.157,-.115,0)
    cup.rotation.set(0,side===1?0:PI,.15,'YXZ')
    phones.add(cup)
  }
  // Recessed volume rocker and the smaller power switch on the right.
  for(const [a,length] of [[.47,.032],[.84,.014]]){
    const key=ctx.box(model,m.ink,.015,-.106*sin(a),.088*cos(a),.014,length,.008,.003)
    key.rotation.x=a
  }
}
