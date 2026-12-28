import assert from 'node:assert/strict'
import test from 'node:test'
import { arrangeLPs, jackets } from '../src/collection.js'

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
