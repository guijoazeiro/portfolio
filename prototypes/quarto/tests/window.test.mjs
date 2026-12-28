import assert from 'node:assert/strict'
import test from 'node:test'
import { paneLayout } from '../src/windowFrame.js'
import { windowOpening } from '../src/walls.js'
import { backdrop, windowGlass } from '../src/windowView.js'

test('nine separate panes fit inside the opening with the sliding sash in the middle',()=>{
  const panes=paneLayout()
  assert.equal(panes.length,9)
  assert.deepEqual(panes.filter(p=>p.sliding),[panes[4]])
  assert.equal(panes[4].x,0)
  assert.ok(panes[4].h<panes[3].h)
  for(const [i,p] of panes.entries()){
    assert.ok(p.w>0&&p.h>0)
    assert.ok(Math.abs(p.x)+p.w/2<windowOpening.width/2)
    assert.ok(Math.abs(p.y)+p.h/2<windowOpening.height/2)
    for(const q of panes.slice(0,i)){
      assert.ok(Math.abs(p.x-q.x)>(p.w+q.w)/2||Math.abs(p.y-q.y)>(p.h+q.h)/2)
    }
  }
  assert.ok(backdrop.width>=windowOpening.width&&backdrop.height>=windowOpening.height)
})

test('glass shares the city and daylight but owns a sparse, separate rain texture',()=>{
  const view={uniforms:{daylight:{value:0},panorama:{value:{}},highlights:{value:{}}}}
  const glass=windowGlass(view,windowOpening)
  const {uniforms}=glass
  assert.equal(uniforms.panorama,view.uniforms.panorama)
  assert.equal(uniforms.highlights,view.uniforms.highlights)
  view.uniforms.daylight.value=.7
  assert.equal(uniforms.daylight.value,.7)
  const rain=uniforms.drops.value
  const {data,width,height}=rain.image
  let coverage=0
  for(let i=2;i<data.length;i+=4)if(data[i])coverage++
  assert.ok(coverage>0&&coverage<width*height*.1)
  let released=false
  rain.addEventListener('dispose',()=>{released=true})
  glass.dispose()
  assert.ok(released)
})
