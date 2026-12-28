import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { daylightRig } from '../src/daylight.js'
import { windowOpening } from '../src/walls.js'

function buildStudy(){
  const scene=new T.Scene()
  const lamp=new T.Group(),hifi=new T.Group(),desk=new T.Group()
  scene.add(lamp,hifi,desk)
  const bulb=new T.MeshBasicMaterial({color:0xffebac})
  const view={uniforms:{daylight:{value:0}}}
  const box=(parent,material,x,y,z,w,h,d)=>{
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material)
    mesh.position.set(x,y,z)
    parent.add(mesh)
    return mesh
  }
  const rim=box(hifi,new T.MeshStandardMaterial(),0,3,0,.5,.01,.5)
  rim.name='Aro da luminária'
  const glow=new T.Sprite(new T.SpriteMaterial({opacity:.42}))
  hifi.add(glow)
  for(let i=-1;i<=1;i++){
    const screen=box(desk,new T.MeshStandardMaterial(),i,1.6,0,.94,.53,.02)
    screen.name='LCD'
  }
  const update=daylightRig({scene,lamp,hifi,desk,box,view,bulb})
  const get=name=>scene.getObjectByName(name)
  return {get,update,view,glow,rim}
}

test('room lights follow the same reversible transition as the city',()=>{
  const {get,update,view,glow,rim}=buildStudy()
  const lamp=get('Abajur'),records=get('Luminária dos discos'),sun=get('Sol')
  const screen=get('LCD').material
  update(0)
  const night=[lamp.intensity,records.intensity,screen.emissiveIntensity]
  assert.ok(night.every(n=>n>0))
  assert.equal(sun.intensity,0)
  assert.equal(get('Raios de sol').visible,false)
  update(.5)
  assert.equal(view.uniforms.daylight.value,.5)
  assert.ok(lamp.intensity>0&&lamp.intensity<night[0])
  const halfSun=sun.intensity
  update(1)
  assert.ok(sun.intensity>halfSun&&halfSun>0)
  assert.equal(lamp.intensity+records.intensity+glow.material.opacity+rim.material.emissiveIntensity,0)
  assert.ok(screen.emissiveIntensity>0&&screen.emissiveIntensity<night[2])
  assert.equal(get('Raios de sol').visible,true)
  update(.27)
  update(0)
  assert.equal(glow.material.opacity,.42)
  assert.deepEqual([lamp.intensity,records.intensity,screen.emissiveIntensity],night)
})

test('sunlight traces back to the window and stops at the floor',()=>{
  const {get,update}=buildStudy()
  update(1)
  const sun=get('Sol')
  assert.ok(sun.castShadow)
  const {position,color}=get('Raios de sol').geometry.attributes
  const ray=sun.target.position.clone().sub(sun.position)
  assert.ok(ray.x>0&&ray.y<0)
  const origin=new T.Vector3()
  let count=0
  for(let i=0;i<position.count;i++){
    origin.fromBufferAttribute(position,i)
    assert.ok(origin.y>=0)
    if(color.getW(i)===0)continue
    count++
    origin.addScaledVector(ray,(windowOpening.x-origin.x)/ray.x)
    assert.ok(Math.abs(origin.z-windowOpening.z)<windowOpening.width/2)
    assert.ok(Math.abs(origin.y-windowOpening.y)<windowOpening.height/2)
  }
  assert.ok(count>0)
})
