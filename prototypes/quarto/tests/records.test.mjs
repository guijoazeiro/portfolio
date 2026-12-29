import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { arrangeLPs, jackets } from '../src/collection.js'
import { albums, paperGeometry } from '../src/pressings.js'
import { sleeveFront } from '../src/records.js'

test('the printed face is the solid sleeve front, with the full image inside the bevel',()=>{
  const geometry=sleeveFront()
  const front=new T.Mesh(geometry)
  const ray=new T.Raycaster()
  for(const x of [-.349,.08,.349]){
    for(const y of [-.348,.12,.348]){
      ray.set(new T.Vector3(x,y,1),new T.Vector3(0,0,-1))
      const hits=ray.intersectObject(front)
      assert.equal(hits.length,1)
      const [{point,uv}]=hits
      assert.ok(Math.abs(point.z-.0045)<1e-7)
      assert.ok(Math.abs(uv.x-(.5+x/.7))<1e-6)
      assert.ok(Math.abs(uv.y-(.5+y/.7))<1e-6)
    }
  }
  ray.set(new T.Vector3(1,.1,0),new T.Vector3(-1,0,0))
  assert.equal(ray.intersectObject(front)[0].uv.x,1)
  geometry.dispose()
  front.material.dispose()
})

test('each album has a distinct local label and close-up link',()=>{
  assert.deepEqual(albums.map(a=>a.id),['racionais','jay-z','westside-gunn'])
  assert.equal(new Set(albums.map(a=>a.label.file)).size,albums.length)
  for(const {label} of albums){
    const asset=new URL('../public/selos/'+label.file,import.meta.url)
    assert.ok(statSync(asset).size>0)
  }
})

test('label UVs keep the spindle centred and exclude the sleeve',()=>{
  const sizes={
    'sobrevivendo-no-inferno.webp':[1024,834],
    'reasonable-doubt.jpg':[1200,900],
    'pray-for-paris.jpg':[1200,1200]
  }
  for(const {label} of albums){
    const [width,height]=sizes[label.file]
    const geometry=paperGeometry(label,{width,height})
    const {uv,position}=geometry.attributes
    for(let i=0;i<uv.count;i++){
      const x=uv.getX(i)*width,y=(1-uv.getY(i))*height
      assert.ok(x>=0 && x<=(label.rightEdge??width)+.001 && y>=0 && y<=height)
      const r=Math.hypot((x-label.center[0])/label.radius[0],(y-label.center[1])/label.radius[1])
      const distance=Math.hypot(position.getX(i),position.getY(i))
      if(distance<.012)assert.ok(r>.10 && r<.12)
      if(distance>.101 && x<(label.rightEdge??width)-.001)assert.ok(r>.9 && r<1.1)
    }
    geometry.dispose()
  }
})

test('vinyl jackets stand inside the two side bays and clear the dividers',()=>{
  const rows=arrangeLPs()
  assert.equal(rows.length,68)
  const geo=jackets(rows)
  const {position,uv,normal}=geo.attributes
  for(const attr of [position,uv,normal])assert.ok(attr.array.every(Number.isFinite))
  const step=position.count/rows.length
  for(let i=0;i<rows.length;i++){
    let low=Infinity
    for(let j=i*step;j<(i+1)*step;j++){
      const x=Math.abs(position.getX(j))
      assert.ok(x>.417 && x<1.152)
      assert.ok(position.getY(j)<.78)
      assert.ok(position.getZ(j)>-.374 && position.getZ(j)<.404)
      low=Math.min(low,position.getY(j))
      assert.equal(Math.floor(uv.getX(j)*rows.length),i)
    }
    assert.ok(Math.abs(low)<1e-6)
  }
  geo.dispose()
})

test('leaning jackets clear their neighbours at the bottom and at the top',()=>{
  for(const side of [-1,1]){
    const row=arrangeLPs().filter(lp=>Math.sign(lp.x)===side)
    assert.ok(row.some(lp=>lp.angle===0) && row.some(lp=>lp.angle!==0))
    for(let i=1;i<row.length;i++){
      const a=row[i-1],b=row[i]
      // Project both rectangles onto the normal of the previous sleeve.
      const separation=-side*((b.x-a.x)*Math.cos(a.angle)+(b.y-a.y)*Math.sin(a.angle))
      const delta=b.angle-a.angle
      const extent=(a.w+b.w*Math.cos(delta)+b.h*Math.abs(Math.sin(delta)))/2
      assert.ok(separation>extent)
    }
  }
})
