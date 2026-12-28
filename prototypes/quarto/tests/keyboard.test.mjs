import assert from 'node:assert/strict'
import test from 'node:test'
import { keyLayout, keycaps } from '../src/keyboard.js'

test('the compact keyboard leaves room for the encoder and aligns the arrow keys',()=>{
  const keys=keyLayout()
  const rows=Array.from({length:6},(_,i)=>keys.filter(k=>k.row===i))
  assert.deepEqual(rows.map(r=>r.length),[13,15,15,14,14,9])
  for(const row of rows){
    for(let i=1;i<row.length;i++){
      const a=row[i-1],b=row[i]
      assert.ok(a.x+a.width/2<=b.x-b.width/2+1e-6)
    }
  }
  const f12=rows[0].at(-1)
  assert.ok(f12.x+f12.width/2<.373-.035)
  assert.deepEqual(rows[5].slice(-3).map(k=>k.label),['←','↓','→'])
  assert.equal(rows[4].at(-2).x,rows[5].at(-2).x)
  assert.equal(rows[4].at(-1).x,rows[5].at(-1).x)
})

test('caps form one finite mesh with lighter rows at the back',()=>{
  const keys=keyLayout()
  const geometry=keycaps(keys)
  const {position,normal,color}=geometry.attributes
  for(const attribute of [position,normal,color])assert.ok(attribute.array.every(Number.isFinite))
  const step=position.count/keys.length
  const tops=keys.map((_,i)=>(i+1)*step-1)
  for(const i of tops)assert.ok(normal.getY(i)>.99)
  for(let i=1;i<keys.length;i++)if(keys[i].row!==keys[i-1].row){
    assert.ok(color.getX(tops[i])<color.getX(tops[i-1]))
  }
  geometry.dispose()
})
