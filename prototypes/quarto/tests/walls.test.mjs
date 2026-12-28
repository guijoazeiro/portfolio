import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { wallGeometry, skirtingGeometry } from '../src/walls.js'

test('the opening clears the existing window but stays enclosed on every side',()=>{
  const wall=new T.Mesh(wallGeometry(true))
  const ray=new T.Raycaster()
  function hit(y,z){
    ray.set(new T.Vector3(-2,y,z),new T.Vector3(-1,0,0))
    return ray.intersectObject(wall,false)[0]?.point
  }
  for(const y of [.70,2.2,3.69])for(const z of [-2.88,-1.49,-.11]){
    assert.equal(hit(y,z),undefined)
  }
  for(const [y,z] of [[.60,-1.49],[3.8,-1.49],[2.2,-3],[2.2,0]]){
    assert.ok(Math.abs(hit(y,z).x+3.55)<1e-6)
  }
  wall.geometry.dispose()
  wall.material.dispose()
})

test('the skirting meets in a flush mitre and stays clear of the furniture',()=>{
  const joints=[]
  for(const left of [false,true]){
    const geo=skirtingGeometry(left)
    const {position,normal}=geo.attributes
    const vertices=new Set()
    for(let i=0;i<position.count;i++){
      const x=position.getX(i)+3.55,z=position.getZ(i)+3.16,y=position.getY(i)
      assert.ok((left?x:z)<=.03501)
      assert.ok(Math.abs(new T.Vector3().fromBufferAttribute(normal,i).length()-1)<1e-6)
      if(Math.abs(x-z)<1e-6)vertices.add([x,y,z].map(n=>n.toFixed(5)).join(','))
    }
    geo.computeBoundingBox()
    assert.equal(geo.boundingBox.min.y,0)
    assert.ok(vertices.size>10)
    joints.push(vertices)
    geo.dispose()
  }
  assert.deepEqual(joints[0],joints[1])
})
