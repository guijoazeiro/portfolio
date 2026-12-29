import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { veneer } from './woodwork.js'
import { makeTurntable, grooves } from './turntable.js'
import { makeCollection } from './collection.js'

const top=1.17
const base=.308

function cabinet(ctx,hifi,wood){
  const {box,group,mat,shade,cylinder,ink,brass}=ctx
  const trim=mat(0x3d241c,.63)
  shade(hifi,0,.007,0,3.36,1.55,.89)
  shade(hifi,0,.008,0,2.96,1.22,.77)
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const foot=group(hifi,sx*1.077,.116,sz*.3)
    foot.rotation.z=.136*sx
    foot.rotation.x=-.101*sz
    cylinder(foot,wood,0,.011,0,.064,.219,.039)
    cylinder(foot,brass,0,-.096,0,.04,.031,.038)
    cylinder(foot,ink,0,-.113,0,.036,.007)
    shade(hifi,1.093*sx,.006,.311*sz,.289,.248,.85)
  }
  // Veneer runs along the long dimension, including the upright panels.
  function board(x,y,w,h,d,vertical=false){
    const part=box(hifi,wood,x,y,0,w,h,d,.009)
    const {position,normal,uv}=part.geometry.attributes
    for(let i=0;i<uv.count;i++){
      const xx=position.getX(i), yy=position.getY(i), zz=position.getZ(i)
      const nx=Math.abs(normal.getX(i)),ny=Math.abs(normal.getY(i))
      const u=vertical?yy:(nx>.5?-zz:xx)
      const v=vertical?(nx>.5?zz:xx):ny>.5?zz:yy
      uv.setXY(i,.5+u/(vertical?1.1:2.6),.5+v*.88+y*.08)
    }
  }
  box(hifi,trim,0,.7,-.391,2.39,.801,.033)
  box(hifi,trim,0,.211,0,2.34,.031,.75,.007)
  board(0,.266,2.456,.084,.828)
  for(const x of [-1.19,-.391,.391,1.19]){
    board(x,.698,Math.abs(x)>1 ? .076 : .052,.78,.808,true)
  }
  board(0,top-.041,2.502,.082,.872)
  for(const x of [-.7845,0,.7845]){
    shade(hifi,x,base+.001,.064,.987,.903,.8)
    shade(hifi,x,.691,-.372,1.47,1.47,.91,'wall')
  }
}

function speaker(ctx,hifi,wood){
  const {box,group,cylinder,oval,mesh,shade,brass,mat,ink,black}=ctx
  const unit=group(hifi,0,top,.016)
  const graphite=mat(0x2a292b,.55,.11)
  const rubber=mat(0x17171b,.8)
  const cone=mat(0x403e3e,.76)
  cone.side=T.DoubleSide
  shade(unit,0,.002,0,.7,.76,.89)
  for(const x of [-.147,.147])for(const z of [-.159,.159])cylinder(unit,ink,x,.013,z,.035,.026)
  box(unit,wood,0,.365,0,.436,.45,.678,.019).rotation.x=Math.PI/2
  box(unit,black,0,.365,.226,.417,.655,.027,.017)
  box(unit,graphite,0,.365,.24,.408,.646,.013,.014)
  function ring(y,z,r,t,m){
    mesh(unit,new T.TorusGeometry(r,t,10,64),m,0,y,z)
  }
  // The woofer cone slopes inwards from its flexible outer surround.
  for(const [y,r] of [[.279,.16],[.545,.076]]){
    cylinder(unit,ink,0,y,.249,r,.012).rotation.x=Math.PI/2
    ring(y,.256,r*.96,.003,brass)
    const depth=r*.14
    ring(y,.256+depth,r*.779,r*.092,rubber)
    const paper=new T.CylinderGeometry(r*.715,r*.32,depth,64,1,true)
    mesh(unit,paper,cone,0,y,.256+depth*.5).rotation.x=Math.PI/2
    oval(unit,y>.4?brass:black,0,y,.256,r*.388,r*.388,r*.263)
    for(const s of [-1,1])for(const t of [-1,1]){
      cylinder(unit,black,r*.642*s,y+r*.642*t,.256,r*.025,.005).rotation.x=Math.PI/2
    }
  }
  box(unit,brass,0,.089,.248,.068,.015,.004,.002)
  unit.position.x=-.934
  const other=unit.clone()
  other.position.x=.934
  hifi.add(other)
}

// Print directly on the front board. A separate decal competes with the
// cardboard for depth when the approach starts with a very long lens.
export function sleeveFront(){
  const board=new RoundedBoxGeometry(.704,.704,.009,2,.002)
  const {position,uv}=board.attributes
  // Project the full image onto the flat area and continue its outer pixels
  // around the bevel instead of repeating the artwork on each narrow side.
  for(let i=0;i<position.count;i++){
    uv.setXY(i,T.MathUtils.clamp(.5+position.getX(i)/.7,0,1),
      T.MathUtils.clamp(.5+position.getY(i)/.7,0,1))
  }
  return board
}

// The player lifts the jacket from its base. Give the fall a separate
// pivot through the centre so it can't overwrite the player's transforms.
export function mountSleeve(ledge,x){
  const pivot=new T.Group(),sleeve=new T.Group()
  sleeve.name='Capa de vinil'
  sleeve.rotation.x=-.158
  sleeve.position.set(0,-.352,0).applyQuaternion(sleeve.quaternion)
  pivot.position.set(x,.003,.042).sub(sleeve.position)
  pivot.add(sleeve)
  ledge.add(pivot)
  return sleeve
}

function display(ctx,hifi,wood,covers){
  const {group,box,shade,mat,mesh,brass,cylinder,rod}=ctx
  const ledge=group(hifi,0,1.941,-.346)
  shade(ledge,0,-.056,-.093,2.92,.32,.6,'wall')
  box(ledge,wood,0,-.032,0,2.39,.064,.19,.009)
  box(ledge,wood,0,.006,.082,2.39,.03,.026,.005)
  for(const side of [-1,1]){
    box(ledge,brass,side*.839,-.077,-.015,.036,.015,.153,.004)
    box(ledge,brass,side*.839,-.145,-.086,.036,.149,.014,.004)
    rod(ledge,brass,[side*.839,-.176,-.079],[side*.839,-.084,.033],.007)
    cylinder(ledge,brass,side*.839,-.195,-.076,.007,.006).rotation.x=Math.PI/2
  }
  const front=sleeveFront()
  covers.forEach((map,i)=>{
    const x=(i-1)*.781
    const wall=shade(ledge,x,.315,-.092,.979,.993,.63,'wall')
    const base=shade(ledge,x,.001,.04,.887,.095,.8)
    const floor=shade(hifi,0,.003,0,1.18,1.18,.86)
    floor.visible=false
    const sleeve=mountSleeve(ledge,x)
    sleeve.userData.placeShadow=(point,falling)=>{
      wall.visible=base.visible=!falling
      floor.visible=falling&&point.y<1
      if(floor.visible){
        floor.position.set(point.x,.003,point.z)
        hifi.worldToLocal(floor.position)
        floor.material.opacity=.86/(1+5*point.y)
      }
    }
    const edge=mat([0x241c1a,0x514f48,0x2a2220][i])
    // The rightmost jacket opens to the left, away from the side wall.
    const opening=x>0?-1:1
    sleeve.userData.opening=opening
    box(sleeve,edge,0,.352,-.012,.704,.704,.009,.002)
    for(const side of [-1,1]){
      box(sleeve,edge,0,.352+side*.348,0,.704,.008,.015)
      box(sleeve,ctx.white,opening*.351,.352,side*.008,.001,.68,.001)
    }
    box(sleeve,edge,-opening*.348,.352,0,.008,.69,.015)
    // Printed paper retains some neutral fill under the amber sconce.
    const print=mat(0xa6a7ad,.62,0,map)
    print.emissive.set(0xffffff)
    print.emissiveMap=map
    print.emissiveIntensity=.61
    mesh(sleeve,front,print,0,.352,.012,false).name='Arte do álbum'
    // The shadow map is static. Use separate ledge and floor shadows.
    for(const part of sleeve.children){
      part.userData.movable=true
      part.castShadow=false
    }
  })
}

function lamp(ctx,hifi){
  const {cylinder,brass,iron,mesh,bulb,oval}=ctx
  cylinder(hifi,iron,0,3.293,-.418,.087,.046).rotation.x=Math.PI/2
  const path=new T.CatmullRomCurve3([
    [0,3.293,-.411],[0,3.293,-.324],[0,3.455,-.23],[0,3.49,-.062],[0,3.35,.033]
  ].map(p=>new T.Vector3(...p)))
  mesh(hifi,new T.TubeGeometry(path,36,.015,10,false),brass,0,0,0)
  cylinder(hifi,brass,0,3.322,.033,.047,.122)
  const dome=new T.SphereGeometry(.266,48,24,0,Math.PI*2,0,Math.PI/2)
  mesh(hifi,dome,iron,0,3.066,.033).scale.y=.781
  const rim=brass.clone()
  rim.emissive.set(0xff9f38)
  cylinder(hifi,rim,0,3.068,.033,.268,.012).name='Aro da luminária'
  cylinder(hifi,bulb,0,3.058,.033,.255,.009)
  oval(hifi,bulb,0,3.05,.033,.075,.03,.075)
  ctx.glow(hifi,0xffb657,1.28,.49,0,3.016,.033)
  ctx.glow(hifi,0xffa539,.54,.30,.165,3.055,.245)
}

export function makeRecords(ctx,pressings){
  const hifi=ctx.group(ctx.scene,2.342,0,-2.718)
  hifi.name='Estante de discos'
  const grain=veneer()
  const wood=ctx.mat(0xf0d6bd,.53,.02,grain)
  const walnut=ctx.mat(0xb2998b,.47,.015,grain)
  const vinyl=ctx.mat(0xffffff,.38,.12,grooves())
  cabinet(ctx,hifi,wood)
  makeCollection(ctx,hifi,base,vinyl)
  speaker(ctx,hifi,walnut)
  makeTurntable(ctx,hifi,top,walnut,vinyl,pressings)
  display(ctx,hifi,wood,pressings.map(p=>p.cover))
  hifi.traverse(obj=>{if(obj.isMesh)obj.userData.pick='records'})
  lamp(ctx,hifi)
  return hifi
}
