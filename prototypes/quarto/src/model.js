import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap, contactMap, textileMap, oakMap } from './surfaces'
import { makeWalls } from './walls'
import { makeParquet } from './parquet'
import { makePortrait } from './portrait'
import { makeDesk } from './studio'
import { albums } from './pressings.js'
import { makeRecords } from './records'
import { makeBed } from './bed'
import { makePlants } from './bedroom'
import { makeBall } from './football'
import { makeNightstand } from './nightstand'
import { daylightRig } from './daylight'
import { makeWindow } from './windowFrame'

export async function buildRoom() {
  const loader = new T.TextureLoader()
  async function load(file){
    const texture=await loader.loadAsync('./'+file)
    texture.colorSpace=T.SRGBColorSpace
    texture.anisotropy=8
    return texture
  }
  const [photo,daylight,pressings]=await Promise.all([
    load('pele.jpeg'),load('dia.png'),
    Promise.all(albums.map(async album=>{
      const [cover,print]=await Promise.all([load(album.file),load('selos/'+album.label.file)])
      return {album,cover,print}
    }))
  ])

  const scene=new T.Scene()
  const textures={wood:oakMap(), weave:textileMap(), contact:contactMap()}
  const mat=(color,roughness=.8,metalness=0,map=null)=>new T.MeshStandardMaterial({color,roughness,metalness,map})
  const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false})
  const wood=(color)=>mat(color,.6,.025,textures.wood)
  const fabric=(color)=>mat(color,.98,0,textures.weave)
  const palette={
    black:mat(0x16151a,.51,.23), iron:mat(0x323036,.42,.54),
    brass:mat(0xbe8747,.36,.64), silver:mat(0xa8a3a1,.39,.6),
    walnut:wood(0xfbe3cb), oak:wood(0xfff5ee), darkwood:wood(0x9d7359),
    ink:mat(0x0e0d10), white:mat(0xf1dcc0), bulb:flat(0xffebac),
    cable:mat(0x201813), led:flat(0x8ad7ff), charcoal:fabric(0x434047)
  }
  const boxGeometry=new T.BoxGeometry()
  const sphereGeometry=new T.SphereGeometry(1,24,16)
  const discGeometry=new T.CylinderGeometry(1,1,1,32)
  const square=new T.PlaneGeometry()
  function group(parent,x=0,y=0,z=0) {
    const g=new T.Group()
    g.position.set(x,y,z)
    parent.add(g)
    return g
  }
  function mesh(parent,geometry,m,x,y,z,shadow=true){
    const obj=new T.Mesh(geometry,m)
    obj.position.set(x,y,z)
    obj.castShadow=shadow && !m.isMeshBasicMaterial
    obj.receiveShadow=!m.isMeshBasicMaterial
    parent.add(obj)
    return obj
  }
  function box(parent,m,x,y,z,w,h,d,round=0) {
    if(round) return mesh(parent,new RoundedBoxGeometry(w,h,d,2,round),m,x,y,z)
    const obj=mesh(parent,boxGeometry,m,x,y,z)
    obj.scale.set(w,h,d)
    return obj
  }
  function cylinder(parent,m,x,y,z,radius,height,bottom=radius) {
    const same=radius===bottom
    const obj=mesh(parent,same?discGeometry:new T.CylinderGeometry(radius,bottom,height,32),m,x,y,z)
    if(same)obj.scale.set(radius,height,radius)
    return obj
  }
  function oval(parent,m,x,y,z,w,h,d) {
    const obj=mesh(parent,sphereGeometry,m,x,y,z)
    obj.scale.set(w,h,d)
    return obj
  }
  function rod(parent,m,from,to,radius){
    const a=new T.Vector3(...from),b=new T.Vector3(...to)
    const dir=b.clone().sub(a)
    const obj=cylinder(parent,m,...a.lerp(b,.5).toArray(),radius,dir.length())
    obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())
    return obj
  }
  function panel(parent,m,x,y,z,w,h,angle=0) {
    const obj=mesh(parent,square,m,x,y,z,false)
    obj.scale.set(w,h,1)
    obj.rotation.y=angle
    return obj
  }
  function shade(parent,x,y,z,w,d,opacity=.64,axis='floor'){
    const m=new T.MeshBasicMaterial({map:textures.contact,transparent:true,opacity,depthWrite:false,color:0x000000})
    const plane=panel(parent,m,x,y,z,w,d)
    if(axis==='floor')plane.rotation.x=-Math.PI/2
    if(axis==='left')plane.rotation.y=Math.PI/2
    return plane
  }
  const haze=canvasMap(128,128,c=>{
    const gradient=c.createRadialGradient(64,64,0,64,64,64)
    gradient.addColorStop(0,'#ffff')
    gradient.addColorStop(.16,'#fff9')
    gradient.addColorStop(.44,'#fff3')
    gradient.addColorStop(1,'#fff0')
    c.fillStyle=gradient
    c.fillRect(0,0,128,128)
  })
  function glow(parent,color,size,opacity,x,y,z){
    const material=new T.SpriteMaterial({
      color,map:haze,transparent:true,blending:T.AdditiveBlending,opacity,
      depthTest:true,depthWrite:false,toneMapped:false
    })
    const sprite=new T.Sprite(material)
    sprite.position.set(x,y,z)
    sprite.scale.set(size,size*.81,1)
    parent.add(sprite)
  }
  const ctx={scene,group,mesh,box,cylinder,oval,rod,panel,shade,glow,mat,flat,wood,fabric,...palette}
  const trim=mat(0x2e292b)
  const room=group(scene)
  // Positive X is the listening end. Positive Z is the foot of the cutaway.
  box(room,trim,0,-.127,0,7.48,.235,6.68,.021)
  makeParquet(ctx,room)
  makeWalls(ctx,room)
  const view=makeWindow(ctx,room,daylight)
  makePortrait(ctx,room,photo,view.uniforms.daylight)

  const desk=makeDesk(ctx)
  const hifi=makeRecords(ctx,pressings)
  makeBed(ctx)
  const lamp=makeNightstand(ctx)
  const football=makeBall(ctx)
  makePlants(ctx)

  shade(room,0,-.253,0,11.9,10,.96)
  shade(room,0,-.251,0,10.9,9.3,.91)
  const setDaylight = daylightRig({...ctx,view,lamp,hifi,desk})
  // Preserve picking membership when meshes leave their original parents.
  desk.traverse(obj=>{if(obj.isMesh)obj.userData.pick='desk'})
  batchRepeatedParts(scene)
  return {scene,setDaylight,desk,hifi,football}
}

// Share a draw call for repeated keys, vinyl spines, casements and foliage.
// World space is fixed in this phase. Future animated parts stay in their own group.
function batchRepeatedParts(scene){
  const sets=new Map()
  scene.updateMatrixWorld(true)
  scene.traverse(obj=>{
    if(!obj.isMesh||obj.material.transparent||obj.userData.movable)return
    const id=obj.geometry.uuid+obj.material.uuid+(obj.userData.pick||'')
    if(!sets.has(id))sets.set(id,[])
    sets.get(id).push(obj)
  })
  for(const objects of sets.values()){
    if(objects.length<3)continue
    const first=objects[0]
    const batch=new T.InstancedMesh(first.geometry,first.material,objects.length)
    batch.userData.pick=first.userData.pick
    batch.castShadow=first.castShadow
    batch.receiveShadow=first.receiveShadow
    objects.forEach((obj,i)=>{
      batch.setMatrixAt(i,obj.matrixWorld)
      obj.removeFromParent()
    })
    scene.add(batch)
  }
}

export function disposeRoom(scene) {
  const resources=new Set()
  scene.traverse(obj=>{
    if(obj.isInstancedMesh)resources.add(obj)
    if(obj.isLight)resources.add(obj)
    if(obj.isMesh||obj.isSprite){
      resources.add(obj.geometry)
      resources.add(obj.material)
      for(const map of [obj.material.map,obj.material.bumpMap,obj.material.roughnessMap]){
        if(map)resources.add(map)
      }
    }
  })
  for(const resource of resources)resource.dispose?.()
}
