import assert from 'node:assert/strict'
import test from 'node:test'
import { moulding, printLayout } from '../src/portrait.js'

test('the portrait preserves the original aspect ratio and leaves room for the caption',()=>{
  const {w,h,y}=printLayout({width:623,height:950})
  assert.ok(Math.abs(w/h-623/950)<1e-9)
  const halfHeight=1.784/2-.053
  assert.ok(w/2+.008<1.205/2-.053)
  assert.ok(y+h/2+.008<halfHeight)
  assert.ok(halfHeight+y-h/2-.008>.17)
})

test('the four mitred rails meet along each edge with the reveal facing the opening',()=>{
  const geo=moulding(1.205,1.784,[[0,-.05],[0,.05],[.053,.05],[.053,.006]])
  const {position,normal,uv}=geo.attributes
  for(const attribute of [position,normal,uv])assert.ok(attribute.array.every(Number.isFinite))
  const step=position.count/4
  for(let side=0;side<4;side++){
    const start=side*step
    const next=(side+1)%4*step
    for(let j=0;j<step;j+=4){
      for(const [a,b] of [[1,0],[2,3]]){
        const left=start+j+a,right=next+j+b
        for(const axis of ['getX','getY','getZ'])assert.equal(position[axis](left),position[axis](right))
      }
    }
    assert.ok(normal.getZ(start+4)>.99)
  }
  assert.ok(normal.getY(0)<-.99)
  assert.ok(normal.getY(8)>.99)
  geo.dispose()
})
