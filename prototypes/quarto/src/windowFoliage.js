import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { randomSequence } from './surfaces.js'
import { heartLeafMap, swordMap } from './leafMaps.js'

const { sin,cos,PI,abs }=Math
const vec=(...p)=>new T.Vector3(...p)

// Bake the shaped leaves of each plant into one mesh. A separate mesh
// carries its round stems. No geometry needs updating when the light changes.
function combine(ctx,parent,parts,material){
  const geo=mergeGeometries(parts)
  for(const part of parts)part.dispose()
  return ctx.mesh(parent,geo,material,0,0,0)
}

function foliage(ctx,parent,blades,map){
  const leaf=ctx.mat(0xffffff,.57,0,map)
  leaf.side=T.DoubleSide
  leaf.vertexColors=true
  leaf.alphaTest=.47
  // A little transmitted colour keeps the backs of the leaves readable.
  leaf.emissiveMap=map
  leaf.emissive.set(0x555331)
  combine(ctx,parent,blades,leaf)
}

function blade(cols,rows,sample){
  const g=new T.PlaneGeometry(1,1,cols,rows)
  const {position,uv}=g.attributes
  const colors=new Float32Array(3*position.count)
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i)*2-1, v=1-uv.getY(i)
    const {point,tone,texV}=sample(u,v)
    position.setXYZ(i,point.x,point.y,point.z)
    colors.fill(tone,3*i,3*i+3)
    if(texV!==undefined)uv.setY(i,texV)
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  g.computeVertexNormals()
  return g
}

export function snakePlant(ctx,parent){
  const random=randomSequence(308)
  // Outside leaves splay and twist away from the younger upright swords.
  // Root x/z, tip x/z, height above the soil, width and initial rotation.
  const leaves=[
    [-.099,.025,-.325,.102,.865,.136,-.34],
    [-.041,-.061,-.084,-.128,1.31,.148,.16],
    [.032,.068,.113,.18,1.081,.151,.39],
    [.098,-.016,.294,-.073,.736,.132,-.42]
  ]
  const blades=leaves.map(([x,z,tx,tz,height,width,rotation],i)=>{
    const twist=(random()-.5)*1.21, tint=.74+.36*random()
    const offset=(1-height/1.55)*random()
    return blade(10,26,(u,t)=>{
      const spread=.45*t+.55*t*t
      const angle=rotation+twist*t+.12*sin(5*t+i)
      const point=vec(x+(tx-x)*spread+.023*sin(PI*t)*sin(6*t+i),
        height*t,z+(tz-z)*spread+.02*sin(PI*t*2+i)*t)
      const taper=(.54+.46*sin(PI*t)**.53)*Math.max(.009,1-t**9)**.92
      const across=.5*width*taper*u*(1+.035*sin(27*t+i))
      const curl=width*taper*(.21*u*u+.024*sin(t*23+u+i))
      point.x+=across*cos(angle)+curl*sin(angle)
      point.z+=curl*cos(angle)-across*sin(angle)
      const tone=tint*(.46+.54*T.MathUtils.smoothstep(t,0,.35))*(1+.08*u)
      return {point,tone,texV:offset+t*height/1.55}
    })
  })
  foliage(ctx,parent,blades,swordMap())
}

// The petiole meets the notch of the heart. Arch the midrib towards the
// tip and roll the two halves around it, including the split fingers.
function heart(start,end,width,arch,roll,tint,large=false){
  const along=end.clone().sub(start)
  const face=large ? vec(0,.68,1) : vec(0,1,.42)
  const across=face.cross(along).normalize().applyAxisAngle(along.clone().normalize(),roll)
  const normal=along.clone().cross(across).normalize()
  return blade(large?18:8,large?24:10,(u,v)=>{
    const t=(v-84/512)/(421/512)
    const curl=.17*u*u+.07*abs(u)+.028*sin(t*29+u*4)*u*u
    const point=start.clone().addScaledVector(along,t)
    point.y+=arch*sin(PI*t)
    point.addScaledVector(across,width*(.5*u+.052*sin(t*PI)))
    point.addScaledVector(normal,-width*curl)
    const tone=tint*(1-.14*u*u+.054*cos(31*v-abs(u)*4))
    return {point,tone}
  })
}

export function monstera(ctx,parent){
  const blades=[], stems=[]
  const leaves=[
    [[-.161,.753,-.124],[-.423,.514,-.058],.418,.084,.35,.86],
    [[.057,.884,-.083],[.365,.59,.035],.444,.117,-.37,1.11],
    [[-.05,.77,.025],[-.243,.497,.273],.412,.099,.39,.94],
    [[.225,.62,.034],[.507,.371,.231],.383,.095,-.31,.73],
    [[-.236,.481,.097],[-.484,.187,.169],.326,.082,.26,.91],
    [[.081,.46,.141],[.29,.19,.425],.392,.081,-.44,.85],
    [[-.038,.66,.19],[-.072,.224,.494],.526,.107,.27,1.09],
    [[-.096,.328,.115],[-.285,.101,.256],.252,.048,-.29,.87]
  ]
  for(const [from,to,width,arch,roll,tint] of leaves){
    const a=vec(...from)
    const root=vec(a.x*.35,-.014,a.z*.32)
    const elbow=vec(a.x*.38,a.y*.79,a.z*.26)
    stems.push(new T.TubeGeometry(new T.QuadraticBezierCurve3(root,elbow,a),12,.009,6))
    blades.push(heart(a,vec(...to),width,arch,roll,tint,true))
  }
  combine(ctx,parent,stems,ctx.mat(0x526729))
  foliage(ctx,parent,blades,heartLeafMap(true))
}

export function hangingPothos(ctx,parent){
  const blades=[], stems=[]
  const r=randomSequence(45)
  const stem=(curve,radius,segments)=>stems.push(new T.TubeGeometry(curve,segments,radius,5))
  for(let i=0;i<17;i++){
    const a=i*2.4, height=.052+.128*r()
    const start=vec(.09*sin(a),height,.09*cos(a))
    const reach=.271+.109*r()
    const end=vec(reach*sin(a),height-.081-.194*r(),reach*cos(a))
    stem(new T.LineCurve3(vec(0,-.012,0),start),.004,1)
    blades.push(heart(start,end,.161+.086*r(),.062+.039*r(),r()-.5,.69+.46*r()))
  }
  // Vines crest the rim, then fall to different lengths under their own weight.
  for(const [x,z,drop,count,drift] of [
    [-.183,-.117,.47,7,-.057],[-.187,.139,.84,10,-.085],
    [-.071,.228,.56,8,.038],[.064,.221,.992,11,-.072],
    [.181,.161,.64,8,.082],[.213,-.097,.354,5,.036]
  ]){
    const vine=new T.CatmullRomCurve3([
      vec(x*.38,-.01,z*.38),vec(x*.87,.057,z*.87),vec(x*1.15,-.043,z*1.15),
      vec(x*1.24+drift,-drop*.47,z*1.13),vec(x*1.14-drift*.52,-drop*.79,z*1.21),
      vec(x+drift,-drop,z*1.26)
    ])
    stem(vine,.0047,24)
    for(let i=0;i<count;i++){
      const t=i/(count-1)
      const start=vine.getPointAt(.21+.79*t)
      const size=(.178+.069*r())*(1-.346*t)
      const end=start.clone().add(vec((i%2?1:-1)*(.22+.48*r()),-.68-r()*.38,.13+.53*r()).multiplyScalar(size))
      blades.push(heart(start,end,size*.81,.021,(r()-.5)*1.61,.61+.58*r()))
    }
  }
  combine(ctx,parent,stems,ctx.mat(0x53672a))
  foliage(ctx,parent,blades,heartLeafMap(false))
}
