import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { footballGeometry } from '../src/football.js'

test('the 32 leather panels form a closed ball resting on the floor', () => {
  const geometry = footballGeometry()
  const { position, normal, uv } = geometry.attributes
  const points = Array.from({length:position.count}, (_,i) => new Vector3().fromBufferAttribute(position,i))
  // Match by position because each panel has separate UVs and edge normals.
  const keys = points.map(p => p.toArray().join(','))
  const edges = new Map()
  const centers = [0,0,0]
  const n = new Vector3()
  for (const [i,p] of points.entries()) {
    assert.ok(n.fromBufferAttribute(normal,i).dot(p) > 0)
    const u = uv.getX(i)*3
    if (uv.getY(i) === .5 && Math.abs(u%1-.5) < 1e-6) centers[Math.floor(u)]++
  }
  assert.deepEqual(centers,[12,19,1]) // Black, ivory and the single valve panel.
  const indices = geometry.index.array
  for (let i=0;i<indices.length;i+=3) {
    for (let j=0;j<3;j++) {
      const a = keys[indices[i+j]]
      const b = keys[indices[i+(j+1)%3]]
      const edge = a<b ? a+'|'+b : b+'|'+a
      edges.set(edge,(edges.get(edge) ?? 0)+1)
    }
  }
  for (const count of edges.values()) assert.equal(count,2)
  geometry.computeBoundingBox()
  assert.ok(Math.abs(geometry.boundingBox.min.y+.21) < 1e-6)
  geometry.dispose()
})
