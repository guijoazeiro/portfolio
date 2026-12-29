import * as T from 'three'
import { canvasMap, randomSequence } from './surfaces.js'
import { hangingPothos, monstera, snakePlant } from './windowFoliage.js'

const { sin,cos,PI }=Math

function stoneware(){
  return canvasMap(384,192,(c,w,h,r)=>{
    c.fillStyle='#faf5ed'
    c.fillRect(0,0,w,h)
    for(let i=0;i<2600;i++){
      c.fillStyle='rgba(70,47,30,'+(.06+.34*r())+')'
      c.beginPath()
      c.arc(w*r(),h*r(),.18+.84*r(),0,2*PI)
      c.fill()
    }
  })
}

// Build a ceramic vessel around the soil level, the origin of each plant.
function planter(ctx,plant,radius,height,glaze,soil,gravel){
  const profile=[
    [0,-height],[.78,-height],[.84,-height+.011],[.89,-height+.036],
    [.974,-.041],[1,-.019],[1,.022],[.984,.034],[.919,.034],[.904,.023],[.899,-.034]
  ].map(([r,y])=>new T.Vector2(r*radius,y))
  const pot=new T.LatheGeometry(profile,48)
  const {uv,position}=pot.attributes
  for(let i=0;i<position.count;i++){
    uv.setY(i,(position.getY(i)+height)/(height+.034))
  }
  ctx.mesh(plant,pot,glaze,0,0,0)
  ctx.cylinder(plant,soil,0,-.012,0,radius*.90,.024)
  const r=randomSequence(126)
  for(let i=0;i<29;i++){
    const a=i*2.4, dist=radius*(.26+.57*r()), size=.006+.011*r()
    ctx.oval(plant,gravel,dist*sin(a),.001,dist*cos(a),size,.58*size,.74*size)
  }
}

function stand(ctx,plant,radius,height,depth){
  const {rod,cylinder,iron,shade}=ctx
  shade(plant,0,-height+.008,0,radius*4.6,radius*4.2,.84)
  cylinder(plant,iron,0,-depth-.013,0,radius*.92,.026)
  for(let i=0;i<3;i++){
    const a=.67+i*2*PI/3
    const x=sin(a)*radius, z=cos(a)*radius
    rod(plant,iron,[x*1.12,-height+.012,z*1.12],[x,-depth+.095,z],.014)
    rod(plant,iron,[x*.84,-depth-.013,z*.84],[x*1.03,-depth-.013,z*1.03],.013)
    cylinder(plant,iron,x*1.12,-height+.01,z*1.12,.021,.02)
    shade(plant,x*1.12,-height+.006,z*1.12,.135,.13,.79)
  }
}

const bracketHeight=3.924,cordHeight=bracketHeight-.073

export function suspendPlant(plant){
  // The bottom of the ring is where the three cords meet.
  const pivot=new T.Group()
  pivot.name='Suspensão da jiboia'
  pivot.position.copy(plant.position)
  pivot.position.y=cordHeight
  plant.parent.add(pivot)
  plant.position.sub(pivot.position)
  pivot.add(plant)
  return pivot
}

function hanger(ctx,plant){
  const {brass,iron,rod,mesh,oval}=ctx
  const cord=ctx.mat(0xc19765,.87)
  // The bracket runs from the plaster above the window to the suspension ring.
  const anchor=ctx.group(plant.parent,plant.position.x,bracketHeight,plant.position.z)
  rod(anchor,iron,[-.455,0,0],[0,0,0],.014)
  rod(anchor,iron,[-.454,-.124,0],[-.23,0,0],.009)
  mesh(anchor,new T.TorusGeometry(.038,.007,8,24),brass,0,-.04,0).rotation.y=plant.rotation.y
  for(let i=0;i<3;i++){
    const a=i*2*PI/3+.36
    const point=[.226*sin(a),.01,.226*cos(a)]
    rod(plant,cord,[0,cordHeight-plant.position.y,0],point,.0055)
    rod(plant,cord,point,[.14*sin(a),-.235,.14*cos(a)],.0055)
    oval(plant,brass,point[0],point[1],point[2],.014,.015,.014)
  }
}

export function makePlants(ctx){
  const {group,scene,mat}=ctx
  const texture=stoneware()
  const soil=mat(0x302017,.98), gravel=mat(0x856046,.91)
  const clay=mat(0xb86943,.76,0,texture)
  const ivory=mat(0xe2d0b4,.83,0,texture)
  function pot(name,x,y,z,radius,height,glaze){
    const plant=group(scene,x,y,z)
    plant.name=name
    plant.rotation.y=.754
    planter(ctx,plant,radius,height,glaze,soil,gravel)
    return plant
  }

  const large=pot('Costela-de-adão',-2.952,.634,-.396,.259,.365,ivory)
  stand(ctx,large,.259,.634,.365)
  monstera(ctx,large)

  const swords=pot('Espada-de-são-jorge',-2.803,.482,-1.461,.201,.325,clay)
  stand(ctx,swords,.201,.482,.325)
  snakePlant(ctx,swords)

  const suspended=pot('Jiboia da janela',-3.10,2.985,-.686,.212,.244,clay)
  hanger(ctx,suspended)
  const leaves=group(suspended)
  leaves.name='Folhas da jiboia'
  hangingPothos(ctx,leaves)
  suspendPlant(suspended)
  // Keep the gravel and cords out of the room's static world-space batches.
  suspended.traverse(obj=>{if(obj.isMesh)obj.userData.movable=true})
}
