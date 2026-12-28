import * as T from 'three'
import { canvasMap } from './surfaces.js'

const {PI,cos,sin}=Math

// The two glass faces meet at the front right of the desk. The wide
// side faces the seat (+Z), the narrower front faces the record shelf (+X).
function glazing(ctx,pc){
  const glass=canvasMap(256,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w*.76,h)
    g.addColorStop(0,'#d8e6ff57')
    g.addColorStop(.2,'#9fb1cb3c')
    g.addColorStop(.39,'#75859928')
    g.addColorStop(.4,'#46566c29')
    g.addColorStop(.68,'#12152437')
    g.addColorStop(1,'#32252334')
    c.fillStyle=g
    c.fillRect(0,0,w,h)
    c.strokeStyle='#c8dbed35'
    c.lineWidth=2
    c.strokeRect(0,0,w,h)
  })
  const smoky=ctx.flat(0xe0e8fa,glass)
  Object.assign(smoky,{transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  ctx.panel(pc,smoky,.008,.347,.251,.661,.553)
  ctx.panel(pc,smoky,.339,.347,.032,.438,.553,PI/2)
  const polished=ctx.mat(0x778088,.21,.56)
  ctx.box(pc,polished,.338,.347,.25,.004,.554,.004)
}

// A perforated grille stays legible at room scale without a mesh per hole.
function grille(ctx,cols,rows){
  const map=canvasMap(cols*8,rows*8,(c,w,h)=>{
    c.fillStyle='#62646a'
    c.fillRect(0,0,w,h)
    for(let y=4;y<h;y+=8)for(let x=4;x<w;x+=8){
      c.fillStyle='#94979e'
      c.beginPath()
      c.arc(x,y+.7,2.83,0,2*PI)
      c.fill()
      c.fillStyle='#090b0e'
      c.beginPath()
      c.arc(x,y,2.82,0,2*PI)
      c.fill()
    }
  })
  return ctx.mat(0xd5d6dc,.59,.14,map)
}

function chassis(ctx,pc,m){
  const {box,shade,panel,cylinder}=ctx
  shade(pc,0,.001,0,.95,.67,.85)
  for(const x of [-.29,.29])for(const z of [-.199,.199]){
    box(pc,m.rubber,x,.018,z,.072,.036,.066,.006)
    shade(pc,x,.002,z,.143,.119,.84)
  }
  box(pc,m.black,0,.052,0,.68,.044,.504,.005)
  box(pc,m.black,0,.642,0,.68,.041,.504,.005)
  box(pc,m.metal,-.331,.347,0,.018,.552,.5,.003)
  box(pc,m.metal,0,.347,-.24,.658,.552,.018,.003)
  box(pc,m.black,.329,.347,-.219,.021,.554,.067,.002)
  box(pc,m.black,-.331,.347,.243,.021,.554,.017,.002)
  // Rear exhaust, side intake and two lower ventilation slots.
  panel(pc,grille(ctx,16,18),-.321,.478,.078,.236,.221,PI/2)
  panel(pc,grille(ctx,12,36),.209,.347,-.229,.171,.49)
  const lowerGrille=grille(ctx,12,17)
  for(const x of [-.22,-.007,.206]){
    panel(pc,lowerGrille,x,.075,.066,.191,.265).rotation.x=-PI/2
  }
  for(let i=0;i<6;i++)box(pc,m.rubber,-.319,.104+i*.026,.053,.008,.016,.185)
  // Inset magnetic dust screen and the row of top-mounted connectors.
  box(pc,m.rubber,-.007,.664,.026,.606,.005,.342,.002)
  panel(pc,grille(ctx,69,39),-.007,.667,.026,.586,.324).rotation.x=-PI/2
  cylinder(pc,m.rubber,.275,.664,-.197,.022,.006)
  cylinder(pc,m.metal,.275,.668,-.197,.017,.004)
  cylinder(pc,ctx.led,.275,.67,-.197,.004,.002)
  for(const x of [.207,.151,.096]){
    box(pc,m.rubber,x,.664,-.197,.028,.004,.051)
    box(pc,x===.096?m.usb:m.metal,x-.004,.666,-.197,.007,.003,.038)
  }
  cylinder(pc,m.rubber,.035,.665,-.197,.011,.004)
}

function cooler(ctx,pc,m){
  const fan=ctx.group(pc,-.142,.418,.028)
  const disc=(material,z,radius,thickness)=>{
    ctx.cylinder(fan,material,0,0,z,radius,thickness).rotation.x=PI/2
  }
  disc(m.metal,-.018,.121,.052)
  disc(m.rubber,.015,.115,.021)
  ctx.mesh(fan,new T.TorusGeometry(.115,.008,8,44),m.black,0,0,.05)
  // Twisted vanes join the hub to the outer circumference of the fan.
  const blade=new T.PlaneGeometry(1,1,5,9)
  const {position,uv}=blade.attributes
  for(let i=0;i<position.count;i++){
    const t=uv.getY(i), u=uv.getX(i)-.5
    const radius=.031+.076*t-.012*u*u
    const a=.61*u+.42*t*t
    position.setXYZ(i,radius*cos(a),radius*sin(a),.048+u*.026)
  }
  blade.computeVertexNormals()
  const graphite=ctx.mat(0x525360,.48,.22)
  graphite.side=T.DoubleSide
  for(let i=0;i<9;i++){
    ctx.mesh(fan,blade,graphite,0,0,0).rotation.z=i*PI*2/9
  }
  disc(m.metal,.049,.039,.046)
  disc(m.black,.074,.03,.005)
  disc(m.metal,.078,.011,.005)
}

function components(ctx,pc,m){
  const {box,mesh,rod}=ctx
  box(pc,m.black,-.103,.357,-.101,.436,.517,.036,.004)
  box(pc,m.board,-.111,.391,-.069,.394,.396,.021,.003)
  box(pc,m.metal,-.285,.432,-.027,.048,.227,.068,.002)
  for(let i=0;i<8;i++){
    box(pc,m.metal,-.237+i*.029,.556,-.043,.022,.028,.032)
    box(pc,m.metal,-.23+i*.03,.274,-.037,.019,.021,.03)
  }
  for(const x of [.008,.047]){
    box(pc,m.rubber,x,.416,-.017,.029,.247,.107,.004)
    box(pc,m.metal,x,.416,.037,.019,.234,.005)
  }
  cooler(ctx,pc,m)
  // Horizontal graphics card with a fin stack, shroud and a slim exposed rail.
  box(pc,m.black,-.064,.215,.05,.513,.08,.216,.007)
  box(pc,m.board,-.066,.262,.046,.508,.013,.196)
  box(pc,m.metal,-.063,.252,.152,.484,.009,.014)
  for(let i=0;i<33;i++)box(pc,m.metal,-.289+i*.014,.225,.16,.006,.04,.006)
  box(pc,m.rubber,-.064,.193,.161,.484,.017,.016,.005)
  // Sleeved leads enter the board through grommets in the internal tray.
  for(const y of [.132,.427])box(pc,m.rubber,.089,y,-.076,.052,.087,.016,.008)
  for(let i=0;i<4;i++){
    const dx=i*.009
    const curve=new T.CatmullRomCurve3([
      [.012+dx,.246,.157],[.009+dx,.23,.187],[.02+dx,.142,.159],
      [.063+dx,.112,.084],[.076+dx,.131,-.073]
    ].map(p=>new T.Vector3(...p)))
    mesh(pc,new T.TubeGeometry(curve,18,.005,6),i%2?m.black:m.metal,0,0,0)
  }
  for(const y of [.535,.291,.128])rod(pc,m.metal,[.103,y,-.075],[.103,y,-.052],.0055)
}

// Run the two leads down behind the right monitor to the tray under the desk.
function leads(ctx,desk,pc,m){
  const port=ctx.group(desk,pc.position.x-.5,pc.position.y,pc.position.z-.345)
  ctx.cylinder(port,m.metal,0,.003,0,.06,.006)
  ctx.cylinder(port,m.rubber,0,.006,0,.05,.004)
  for(const [x,y,z] of [[-.015,.22,.057],[.018,.135,-.165]]){
    ctx.box(port,m.black,.141,y,z+.345,.047,.029,.038,.004)
    const path=new T.CatmullRomCurve3([
      [.126,y,z+.345],[.066,y-.006,z+.338],[x,y*.68,.102],[x,.049,.009],[x,0,0]
    ].map(p=>new T.Vector3(...p)))
    ctx.mesh(port,new T.TubeGeometry(path,22,.009,7),m.rubber,0,0,0)
  }
}

export function makeComputer(ctx,desk,top){
  const pc=ctx.group(desk,1.706,top,-.01)
  pc.name='Gabinete de vidro'
  const materials={
    black:ctx.mat(0x1c1e23,.39,.31), metal:ctx.mat(0x484953,.46,.39),
    rubber:ctx.mat(0x0d0e11,.72), board:ctx.mat(0x24292b,.67,.23),
    usb:ctx.mat(0x3979b9,.38)
  }
  chassis(ctx,pc,materials)
  components(ctx,pc,materials)
  glazing(ctx,pc)
  leads(ctx,desk,pc,materials)
}
