import * as T from 'three'
import { veneer, drawerFace } from './woodwork'
import { canvasMap, randomSequence } from './surfaces'

const { PI, sin, cos } = Math
const top = .743

function cabinet({box,mesh,mat,shade},table){
  const grain=veneer()
  const walnut=mat(0xffedda,.53,.022,grain)
  const fronts=walnut.clone()
  fronts.vertexColors=true
  const side=mat(0xd2b7a8,.6,.022,grain)
  const shadow=mat(0x1e100d)
  shade(table,0,.007,0,1.51,1.38,.87)
  shade(table,.035,.009,0,1.12,.98,.89)
  box(table,shadow,0,.036,0,.672,.072,.6,.008)
  box(table,shadow,-.017,.368,0,.705,.648,.606,.006)
  for(const z of [-.318,.318]){
    box(table,side,0,.351,z,.68,.75,.034,.007).rotation.z=PI/2
  }
  box(table,side,-.004,.047,0,.754,.041,.608,.006)
  for(const y of [.077,.39]){
    mesh(table,drawerFace(y).rotateY(PI/2),fronts,.34,y,0)
    shade(table,.336,y+.26,0,.34,.158,.81,'left')
  }
  // A narrow shadow gap below the eased edge of the solid top.
  box(table,shadow,0,.695,0,.753,.009,.66,.004)
  box(table,walnut,0,top-.022,0,.775,.044,.689,.01)
}

// Profiles are [radius, height] from the foot of each turned piece.
function turned({mesh},parent,material,profile,segments=48){
  const curve=profile.map(([r,y])=>new T.Vector2(r,y))
  return mesh(parent,new T.LatheGeometry(curve,segments),material,0,0,0)
}

function readingLamp(ctx,table) {
  const {group,mat,shade,bulb,brass,cylinder,glow}=ctx
  const lamp=group(table,-.132,top,-.06)
  lamp.name='Abajur de cobre'
  const bronze=mat(0x75432a,.34,.55)
  const copper=mat(0xbc7041,.32,.57)
  shade(lamp,0,.001,0,.49,.49,.91)
  turned(ctx,lamp,bronze,[
    [0,0],[.139,0],[.15,.004],[.153,.012],[.153,.021],[.147,.027],
    [.14,.03],[.103,.039],[.056,.042],[.049,.048],[.043,.061],[0,.061]
  ])
  cylinder(lamp,brass,0,.021,0,.154,.005)
  turned(ctx,lamp,brass,[
    [.041,.055],[.04,.07],[.031,.076],[.026,.091],[.019,.393],
    [.024,.406],[.032,.41],[.032,.441],[.045,.449],[.049,.471]
  ])
  // The shade rolls under at the lip. The inset diffuser uses the room's
  // existing bulb material, so it dims together with the rest of the lamps.
  const dome=[[.255,.472],[.264,.469],[.272,.471],[.274,.478]]
  for(let i=0;i<=22;i++){
    const a=i*PI/44
    dome.push([.273*cos(a),.483+.224*sin(a)])
  }
  turned(ctx,lamp,copper,dome,64)
  cylinder(lamp,bulb,0,.473,0,.258,.011)
  turned(ctx,lamp,bronze,[[.044,.704],[.044,.71],[.038,.716],[.026,.718],[.024,.73],[.016,.735],[0,.735]])
  cylinder(lamp,brass,0,.719,0,.028,.006)
  glow(lamp,0xffa041,1.02,.40,.006,.447,.03)
  // Reflected light along the rolled rim fades with the other room glows.
  for(const a of [.21,.76,1.31]){
    glow(lamp,0xff771b,.353,.32,.28*sin(a),.471,.28*cos(a))
  }
  return lamp
}

function books({group,box,shade,mat,panel},table){
  const stack=group(table,.184,top,-.061)
  const paper=mat(0xe8cfa8,.91,0,canvasMap(32,64,(c,w,h,r)=>{
    for(let y=0;y<h;y++){
      const v=190+Math.floor(r()*65)
      c.fillStyle='rgb('+v+','+v+','+v+')'
      c.fillRect(0,y,w,1)
    }
  }))
  shade(stack,0,.001,0,.45,.52,.86)
  function volume(y,width,length,height,angle,color){
    const book=group(stack,0,y,0)
    book.rotation.y=angle
    const cloth=mat(color,.84)
    box(book,paper,.003,height/2,0,width-.017,height-.011,length-.013,.003)
    for(const level of [.003,height-.003])box(book,cloth,0,level,0,width,.006,length,.002)
    box(book,cloth,-width/2+.005,height/2,0,.012,height,length,.005)
    return book
  }
  volume(0,.244,.319,.061,-.095,0x4c3430)
  const upper=volume(.061,.22,.297,.051,.088,0xb87c51)
  const foil=canvasMap(144,192,(c,w,h)=>{
    c.fillStyle='#936441'
    c.fillRect(0,0,w,h)
    c.lineWidth=3
    c.strokeStyle='#e4bc82'
    c.strokeRect(12,10,120,172)
    c.beginPath()
    c.arc(72,88,35,0,2*PI)
    c.stroke()
    for(let i=0;i<5;i++){
      c.beginPath()
      c.ellipse(72,88,12,35,i*PI/5,0,2*PI)
      c.stroke()
    }
  })
  panel(upper,mat(0xffffff,.76,0,foil),0,.0515,0,.209,.29).rotation.x=-PI/2
}

// Each leaf grows along its own midrib. Fold the two halves away from the
// vein and curl the pointed tip down. Bake the leaves into a single mesh.
function pothos(ctx,table){
  const {group,mesh,shade,mat,cylinder,rod}=ctx
  const pot=group(table,-.133,top,.209)
  const r=randomSequence(1924)
  shade(pot,0,.001,0,.351,.341,.86)
  shade(table,-.144,.494,.336,.44,.38,.61,'wall')
  shade(table,-.21,.255,.336,.3,.46,.47,'wall')
  turned(ctx,pot,mat(0x635044,.69),[
    [0,0],[.068,0],[.074,.006],[.08,.022],[.1,.125],
    [.105,.13],[.105,.145],[.1,.149],[.092,.149],[.089,.126]
  ],32)
  cylinder(pot,mat(0x211813),0,.132,0,.09,.012)

  const positions=[],colors=[],indices=[]
  const palette=[0x566726,0x7a8a2f,0x445720,0x89953a,0x64782a].map(c=>new T.Color(c))
  const stalk=mat(0x596128)
  function leaf(start,axis,length,face){
    const green=palette[Math.floor(r()*palette.length)]
    const along=axis.normalize()
    const across=new T.Vector3().crossVectors(along,face).normalize()
    const normal=new T.Vector3().crossVectors(across,along)
    const base=positions.length/3
    const width=.338+r()*.085
    for(let i=0;i<=9;i++){
      const t=i/9
      const spread=width*sin(PI*t)**.56*(1.38-.89*t)
      for(let j=0;j<=6;j++){
        const u=(j-3)/3
        const p=start.clone()
        p.addScaledVector(along,length*(t-.38*Math.abs(u)*sin(PI*t)*(1-t)**3))
        p.addScaledVector(across,length*(u*spread+.054*t*t))
        p.addScaledVector(normal,length*(.19*sin(PI*t)-.34*spread*Math.abs(u)))
        p.y-=.17*length*t*t
        positions.push(p.x,p.y,p.z)
        const light=(.66+.36*t)*(j===3?1.38:1+.08*u)
        colors.push(green.r*light,green.g*light,green.b*light)
        if(i && j){
          const k=base+7*i+j
          indices.push(k-8,k-7,k,k-8,k,k-1)
        }
      }
    }
  }
  // Short stems fill the pot, with three longer vines over the outer edge.
  for(let i=0;i<22;i++){
    const a=i*2.4, distance=.044+r()*.052
    const height=.169+.106*r()
    const start=new T.Vector3(distance*sin(a),height,distance*cos(a))
    rod(pot,stalk,[start.x*.23,.13,start.z*.23],start.toArray(),.0028)
    leaf(start,new T.Vector3(sin(a),-.9+1.8*r(),cos(a)),.097+.045*r(),new T.Vector3(0,1,0))
  }
  for(const [x,drop,count] of [[-.081,.57,10],[.011,.405,8],[.093,.226,6]]){
    const curve=new T.CatmullRomCurve3([
      new T.Vector3(0,.133,0),new T.Vector3(x,.218,.086),new T.Vector3(x,.144,.177),
      new T.Vector3(x+.016,.015,.19),new T.Vector3(x-.021,-drop*.58,.203),
      new T.Vector3(x-.063,-drop,.198)
    ])
    mesh(pot,new T.TubeGeometry(curve,25,.004,5,false),stalk,0,0,0)
    for(let i=0;i<count;i++){
      const t=i/(count-1)
      const start=curve.getPointAt(.22+.78*t)
      const axis=new T.Vector3((i%2?-1:1)*(.38+.57*r()),-.7-r()*.48,.18+r()*.32)
      leaf(start,axis,(.124+.028*r())*(1-.47*t),new T.Vector3(.4*r()-.2,.22,1))
    }
  }
  const leaves=new T.BufferGeometry()
  leaves.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  leaves.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  leaves.setIndex(indices)
  leaves.computeVertexNormals()
  const foliage=mat(0xffffff,.67)
  foliage.side=T.DoubleSide
  foliage.vertexColors=true
  mesh(pot,leaves,foliage,0,0,0)
}

export function makeNightstand(ctx){
  const table=ctx.group(ctx.scene,-3.107,0,2.904)
  table.name='Mesa de cabeceira'
  cabinet(ctx,table)
  const lamp=readingLamp(ctx,table)
  books(ctx,table)
  pothos(ctx,table)
  return lamp
}
