import assert from 'node:assert/strict'
import test from 'node:test'
import {Group,OrthographicCamera,Scene,Vector3} from 'three'
import {ballPhysics,lobVelocity,shotVelocity,flightPath} from '../src/ballPhysics.js'
import {furniture,surfaceBelow} from '../src/roomCollisions.js'
import {quickShot,shotDirection} from '../src/ballControls.js'
import {ballRadius,ballStart} from '../src/football.js'
import {bottleHeight,bottleRadius} from '../src/bottle.js'
import {roomBounds} from '../src/walls.js'
import {mountSleeve} from '../src/records.js'
import {suspendPlant} from '../src/bedroom.js'
import {portraitSize} from '../src/portrait.js'

// Room transforms without the textures, lights or WebGL renderer.
function room(){
  const scene=new Scene()
  for(const [name,x,y,z,angle=0] of [
    ['Cama',-3.48,0,1.397],
    ['Mesa de cabeceira',-3.107,0,2.904],
    ['Mesa do setup',-1.054,0,-2.63],
    ['Estante de discos',2.342,0,-2.718],
    ['Cadeira do setup',-.985,0,-1.296,-.205],
    ['Costela-de-adão',-2.952,.634,-.396],
    ['Espada-de-são-jorge',-2.803,.482,-1.461]
  ]){
    const part=new Group()
    part.name=name
    part.position.set(x,y,z)
    part.rotation.y=angle
    scene.add(part)
  }
  const ball=new Group()
  ball.position.set(...ballStart)
  const bottle=new Group()
  bottle.position.set(-1.748,1.094,.23)
  scene.getObjectByName('Mesa do setup').add(bottle)
  const ledge=new Group()
  ledge.position.set(0,1.941,-.346)
  scene.getObjectByName('Estante de discos').add(ledge)
  const covers=[-1,0,1].map(side=>mountSleeve(ledge,side*.781))
  const frame=new Group()
  frame.name='Quadro do Pelé'
  frame.position.set(-3.488,2.526,1.61)
  frame.rotation.y=Math.PI/2
  const pot=new Group()
  pot.name='Jiboia da janela'
  pot.position.set(-3.1,2.985,-.686)
  pot.rotation.y=.754
  const leaves=new Group()
  leaves.name='Folhas da jiboia'
  pot.add(leaves)
  scene.add(pot,frame)
  const pivot=suspendPlant(pot)
  scene.updateMatrixWorld()
  const solids=furniture(scene)
  return {ball,bottle,scene,covers,frame,pot,pivot,leaves,solids,motion:ballPhysics(ball,solids,bottle)}
}

test('the quick kick clears the bed, rolls to a stop and can be put back exactly',()=>{
  const {ball,motion,scene}=room()
  const home=ball.position.clone(),pose=ball.quaternion.clone()
  const transforms=scene.children.map(obj=>obj.matrixWorld.clone())
  motion.kick(quickShot(home),.78)
  motion.advance(.1)
  assert.ok(ball.position.y>ballRadius)
  assert.ok(ball.quaternion.angleTo(pose)>.1)
  motion.advance(4)
  assert.equal(motion.moving(),false)
  assert.equal(motion.velocity.length(),0)
  assert.ok(motion.albums.every(album=>!album.down()))
  assert.equal(motion.portrait.down(),false)
  assert.equal(motion.plant.moving(),false)
  assert.equal(ball.position.y,ballRadius)
  assert.ok(ball.position.x>0&&ball.position.z<2)
  scene.updateMatrixWorld()
  assert.deepEqual(scene.children.map(obj=>obj.matrixWorld),transforms)
  motion.reset()
  assert.deepEqual(ball.position,home)
  assert.ok(ball.quaternion.equals(pose))
})

test('a hit releases the portrait onto the pillows face up and shakes the hanging plant',()=>{
  for(const fps of [12,60]){
    const {ball,frame,pivot,solids,motion}=room()
    const {portrait,plant}=motion
    const shot=lobVelocity(ball.position,portrait.aim,portrait.apex)
    const preview=flightPath(ball.position,shot,solids)
    assert.ok(preview.at(-1).distanceTo(portrait.aim)<ballRadius)
    motion.launch(shot)
    motion.advance(.9)
    assert.ok(!portrait.down()&&!plant.moving())
    motion.advance(.36)
    assert.ok(portrait.moving()&&portrait.down())
    assert.ok(Math.abs(pivot.rotation.x)>.07&&Math.abs(pivot.rotation.x)<.16)
    for(let i=0;i<fps*7&&motion.moving();i++)motion.advance(1/fps)
    assert.equal(motion.moving(),false)
    assert.equal(motion.prop.hit(),false)
    assert.ok(motion.albums.every(album=>!album.down()))
    assert.ok(new Vector3(0,0,1).applyQuaternion(frame.quaternion).y>.95)
    const top=frame.localToWorld(new Vector3(0,portraitSize.height/2,0))
    const foot=frame.localToWorld(new Vector3(0,-portraitSize.height/2,0))
    assert.ok(top.y>1.2&&top.y<1.3&&foot.y>.84&&foot.y<.9)
    assert.ok(top.x>-3.48&&foot.x<-.4)
    const above=frame.position.clone()
    above.y+=1
    assert.ok(Math.abs(surfaceBelow(above,solids)-frame.position.y-.056)<.005)
    assert.equal(pivot.quaternion.w,1)
  }
})

test('direct kicks deflect off the pot while its cords stay anchored and its foliage settles',()=>{
  const {ball,pivot,pot,leaves,motion}=room()
  const {plant}=motion
  const anchor=pivot.position.clone(),home=pot.getWorldPosition(new Vector3())
  const length=home.distanceTo(anchor)
  for(let attempt=0;attempt<2;attempt++){
    motion.launch(lobVelocity(ball.position,plant.aim,plant.apex))
    motion.advance(.78)
    assert.equal(plant.moving(),false)
    motion.advance(.14)
    assert.ok(plant.moving()&&motion.velocity.z>0)
    let peak=0,reverse=false,trail=false
    for(let i=0;i<420&&motion.moving();i++){
      motion.advance(1/60)
      const position=pot.getWorldPosition(new Vector3())
      assert.ok(pivot.position.equals(anchor))
      assert.ok(Math.abs(position.distanceTo(anchor)-length)<1e-8)
      peak=Math.max(peak,pivot.rotation.x)
      if(pivot.rotation.x<-.08)reverse=true
      if(Math.abs(leaves.rotation.x)>.04)trail=true
    }
    assert.ok(peak>.25&&peak<=.38&&reverse&&trail)
    assert.equal(motion.portrait.down(),false)
    assert.equal(motion.moving(),false)
    assert.ok(pot.getWorldPosition(new Vector3()).equals(home))
    assert.equal(leaves.quaternion.w,1)
  }
})

test('reset during the fall restores the picture, its wall shadow and the hanging plant',()=>{
  const {ball,frame,pivot,motion}=room()
  const home=frame.position.clone(),pose=frame.quaternion.clone()
  let shadow=1
  frame.userData.setContact=amount=>{shadow=amount}
  const {aim,apex}=motion.portrait
  motion.launch(lobVelocity(ball.position,aim,apex))
  motion.advance(1.46)
  assert.ok(motion.portrait.moving()&&motion.plant.moving())
  assert.equal(shadow,0)
  motion.reset()
  assert.equal(motion.advance(4),false)
  assert.ok(frame.position.equals(home)&&frame.quaternion.equals(pose))
  assert.equal(motion.portrait.down(),false)
  assert.equal(shadow,1)
  assert.equal(pivot.quaternion.w,1)
  assert.deepEqual(ball.position.toArray(),ballStart)
})

test('each impact knocks only the struck jacket off the ledge, in any order',()=>{
  for(const order of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]){
    const {ball,motion,covers}=room()
    const knocked=new Set()
    for(const index of order){
      motion.launch(lobVelocity(ball.position,motion.albums[index].target))
      motion.advance(.15)
      assert.equal(motion.albums[index].down(),false)
      for(let frame=0;frame<96&&motion.moving();frame++)motion.advance(1/12)
      knocked.add(index)
      assert.equal(motion.moving(),false)
      assert.equal(motion.prop.hit(),false)
      for(const [i,album] of motion.albums.entries()){
        assert.equal(album.down(),knocked.has(i))
        const center=covers[i].localToWorld(new Vector3(0,.352,0))
        if(!album.down()){
          assert.ok(center.distanceTo(album.target)<1e-6)
          continue
        }
        const face=covers[i].localToWorld(new Vector3(0,.352,.016))
        assert.ok(center.y>.016&&center.y<.022&&face.y>center.y+.015)
        assert.ok(center.z>-1.9&&center.z<0)
      }
    }
  }
})

test('approaching the record player restores the sleeves without resetting the ball',()=>{
  const {ball,motion,covers}=room()
  const album=motion.albums[1],cover=covers[1]
  const home=cover.localToWorld(new Vector3(0,.352,.017))
  motion.launch(lobVelocity(ball.position,album.target))
  motion.advance(8)
  const settled=ball.position.clone()
  assert.ok(album.down())
  motion.restock(false)
  motion.advance(.3)
  assert.ok(album.moving())
  motion.advance(.6)
  assert.equal(album.down(),false)
  assert.equal(motion.moving(),false)
  assert.ok(ball.position.equals(settled))
  assert.ok(cover.localToWorld(new Vector3(0,.352,.017)).distanceTo(home)<1e-6)
})

test('reset mid-fall and opening the player during a kick both leave the shelf intact',()=>{
  const {ball,motion}=room()
  const shot=lobVelocity(ball.position,motion.albums[2].target)
  motion.launch(shot)
  motion.advance(1.3)
  assert.ok(motion.albums[2].moving())
  motion.reset()
  assert.equal(motion.advance(2),false)
  assert.ok(motion.albums.every(album=>!album.down()))
  motion.launch(shot)
  motion.advance(.55)
  motion.restock(true)
  motion.advance(6)
  assert.ok(motion.albums.every(album=>!album.down()))
})

test('all four sides contain the sphere and absorb part of the kick',()=>{
  for(const [axis,sign,bound] of [
    ['x',-1,roomBounds.left],['x',1,roomBounds.right],
    ['z',-1,roomBounds.back],['z',1,roomBounds.front]
  ]){
    const ball=new Group()
    ball.position.y=ballRadius
    ball.position[axis]=bound-sign*(ballRadius+.2)
    const motion=ballPhysics(ball,[])
    const direction=new Vector3()
    direction[axis]=sign
    motion.kick(direction,1)
    const speed=Math.abs(motion.velocity[axis])
    motion.advance(1/12)
    assert.ok((bound-ball.position[axis])*sign>=ballRadius-1e-8)
    assert.ok(motion.velocity[axis]*sign<0)
    assert.ok(Math.abs(motion.velocity[axis])<speed)
  }
})

test('full power kicks hit the furniture but pass through the open space below the desktop',()=>{
  const {ball,motion}=room()
  for(const [label,x,z,axis,hitAt] of [
    ['bed',.65,1.4,'x',-.125],
    ['nightstand',-2.4,2.98,'x',-2.51],
    ['records',2.2,-1,'z',-2.09],
    ['drawers',-2.68,-1.86,'z',-1.96],
    ['thin desk leg',.937,-1.25,'z',-1.965],
    ['chair',-1.08,-.03,'z',-.67],
    ['planter',-2.35,-.4,'x',-2.47],
    ['back wall under desk',.36,-1.65,'z',roomBounds.back+ballRadius]
  ]){
    motion.reset()
    ball.position.set(x,ballRadius,z)
    const direction=new Vector3()
    direction[axis]=-1
    motion.kick(direction,1)
    for(let i=0;i<45&&motion.velocity[axis]<0;i++)motion.advance(1/180)
    assert.ok(motion.velocity[axis]>0,label)
    assert.ok(Math.abs(ball.position[axis]-hitAt)<.035,label)
  }
})

test('frame rate does not change the path or roll through multiple rebounds',()=>{
  function play(fps){
    const {ball,motion}=room()
    motion.kick(quickShot(ball.position),1)
    for(let i=0;i<fps;i++)motion.advance(1/fps)
    return ball
  }
  const fast=play(120),slow=play(12)
  assert.ok(slow.position.distanceTo(fast.position)<1e-6)
  assert.ok(slow.quaternion.angleTo(fast.quaternion)<1e-6)
})

test('a hard deflection off the chair stays low and comes to rest',()=>{
  const {ball,motion}=room()
  ball.position.set(-.9657,ballRadius,-.4534)
  motion.kick(new Vector3(-.419,0,-.908),1)
  for(let frame=0;frame<360&&motion.moving();frame++){
    motion.advance(1/60)
    assert.ok(ball.position.y>=ballRadius&&ball.position.y<.8)
  }
  assert.equal(motion.moving(),false)
})

test('the direction on the floor projects along the drag after rotating and zooming',()=>{
  const camera=new OrthographicCamera(-6,6,3,-3,.1,70)
  camera.zoom=1.8
  camera.updateProjectionMatrix()
  for(const [x,y,z] of [[10,4,11],[2,6,12],[11,2,3]]){
    camera.position.set(x,y,z)
    camera.lookAt(0,0,0)
    camera.updateMatrixWorld()
    const dir=shotDirection(camera,90,-40)
    assert.ok(Math.abs(dir.y)<1e-8)
    const projected=dir.project(camera).sub(new Vector3().project(camera))
    assert.ok(projected.x>0)
    assert.ok(Math.abs(2*projected.x/projected.y-90/40)<1e-6)
  }
})

test('a long drag lifts the ball while a missed shot leaves the bottle untouched',()=>{
  const {ball,bottle,motion}=room()
  const home=bottle.position.clone()
  ball.position.set(0,ballRadius,.4)
  motion.launch(shotVelocity(new Vector3(1,0,0),1,1))
  motion.advance(.42)
  assert.ok(ball.position.y>2)
  motion.advance(7)
  assert.equal(motion.moving(),false)
  assert.equal(motion.prop.hit(),false)
  assert.ok(bottle.position.equals(home))
  assert.equal(bottle.quaternion.w,1)
})

test('the lob clears the bed and only tips the bottle on contact',()=>{
  const {ball,bottle,solids,motion}=room()
  const target=bottle.localToWorld(new Vector3(0,.32,0))
  const initial=lobVelocity(ball.position,target)
  const preview=flightPath(ball.position,initial,solids)
  assert.ok(preview.some(p=>p.distanceTo(target)<ballRadius))
  motion.launch(initial)
  motion.advance(.5)
  assert.ok(ball.position.distanceTo(preview[18])<1e-6)
  assert.ok(ball.position.y>3&&ball.position.y<roomBounds.height-ballRadius)
  assert.equal(motion.prop.hit(),false)
  assert.equal(bottle.quaternion.w,1)
  motion.advance(.6)
  assert.equal(motion.prop.hit(),true)
  assert.equal(motion.prop.moving(),true)
  motion.advance(6)
  assert.equal(motion.moving(),false)
  const cap=bottle.localToWorld(new Vector3(0,bottleHeight,0))
  assert.ok(Math.abs(cap.y-(1.094+bottleRadius))<.005)
  assert.ok(Math.abs(cap.y-bottle.position.y)<.005)
})

test('a side impact can knock the bottle off the desk at different frame rates',()=>{
  for(const fps of [12,60]){
    const {ball,bottle,motion}=room()
    motion.kick(quickShot(ball.position),.78)
    motion.advance(4)
    motion.launch(lobVelocity(ball.position,bottle.localToWorld(new Vector3(0,.32,0))))
    for(let i=0;i<fps*7&&motion.moving();i++)motion.advance(1/fps)
    assert.equal(motion.moving(),false)
    const cap=bottle.localToWorld(new Vector3(0,bottleHeight,0))
    assert.ok(Math.abs(cap.y-bottleRadius)<.005)
    assert.ok(Math.abs(bottle.position.y-bottleRadius)<.005)
  }
})

test('reset stops both bodies mid-impact and puts them back for the next attempt',()=>{
  const {ball,bottle,motion}=room()
  const home=bottle.position.clone(),pose=bottle.quaternion.clone()
  const target=bottle.localToWorld(new Vector3(0,.32,0))
  for(let i=0;i<2;i++){
    motion.launch(lobVelocity(ball.position,target))
    motion.advance(1.12)
    assert.ok(motion.prop.moving())
    motion.reset()
    assert.equal(motion.advance(2),false)
    assert.equal(motion.prop.hit(),false)
    assert.ok(bottle.position.distanceTo(home)<1e-9)
    assert.ok(bottle.quaternion.equals(pose))
    assert.deepEqual(ball.position.toArray(),ballStart)
  }
})
