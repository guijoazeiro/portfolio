import assert from 'node:assert/strict'
import test from 'node:test'
import { parquetLayout, parquetGeometry } from '../src/parquet.js'

test('the end cuts and four-strip blocks fill the wooden floor exactly once',()=>{
  const pieces=parquetLayout()
  const field=pieces.filter(piece=>!piece.edge)
  assert.equal(field.length,12*11*4)
  for(let i=0;i<field.length;i++){
    const board=field[i]
    assert.equal(board.length,4*board.breadth)
    assert.equal(board.alongZ,Math.floor(i/4)%2===1)
  }
  const rects=pieces.map(({x,z,alongZ,length,breadth})=>({
    x,z,w:alongZ?breadth:length,d:alongZ?length:breadth
  }))
  let area=0
  for(const [i,a] of rects.entries()){
    assert.ok(Math.abs(a.x)+a.w/2<=7.45/2+1e-9)
    assert.ok(Math.abs(a.z)+a.d/2<=6.65/2+1e-9)
    area+=a.w*a.d
    for(let j=0;j<i;j++){
      const b=rects[j]
      const overlapX=(a.w+b.w)/2-Math.abs(a.x-b.x)
      const overlapZ=(a.d+b.d)/2-Math.abs(a.z-b.z)
      assert.ok(Math.min(overlapX,overlapZ)<1e-9)
    }
  }
  assert.ok(Math.abs(area-7.45*6.65)<1e-9)
})

test('bevels stay below furniture and grain follows the long side of each board',()=>{
  const pieces=parquetLayout()
  const geo=parquetGeometry(pieces)
  const {position,uv,normal,color}=geo.attributes
  for(const attr of [position,uv,normal,color])assert.ok(attr.array.every(Number.isFinite))
  assert.ok(uv.array.every(n=>n>=0&&n<=1))
  const step=position.count/pieces.length
  for(const [i,board] of pieces.entries()){
    const start=i*step
    const end=start+step
    for(let k=start;k<end;k++){
      assert.ok(position.getY(k)<=0)
      if(k>=end-4)assert.equal(position.getY(k),0)
    }
    const duZ=Math.abs(uv.getX(start)-uv.getX(start+1))
    const duX=Math.abs(uv.getX(start+1)-uv.getX(start+2))
    assert.equal(duZ>duX,board.alongZ)
  }
  geo.dispose()
})
