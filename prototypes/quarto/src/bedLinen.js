import * as T from 'three'
import { randomSequence } from './surfaces'

const { abs, cos, exp, max, min, PI, sin, sqrt } = Math
const TAU = 2 * PI
const directions = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]]

export const bell = (x, width) => exp(-((x / width) ** 2))

// A seamless height field also supplies the subtle colour variation of the yarn.
// Sample at material coordinates so the weave bends around folds with the fabric.
function weave(knit) {
  const size = 256
  const bytes = new Uint8Array(size * size * 4)
  const random = randomSequence(knit ? 623 : 781)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size
      const thread = sin(TAU * (u * 64 + .07 * sin(v * TAU * 3)))
      const cross = cos(TAU * (v * 64 + .1 * sin(u * TAU * 4)))
      const fibre = (random() - .5) * 27
      let value
      if (knit) {
        // Pairs of slanted loops between broad vertical ribs.
        const stitch = cos(TAU * (v * 29 - .64 * abs(sin(PI * 18 * u))))
        const rib = cos(TAU * u * 9)
        const yarn = cos(TAU * u * 18 + .18 * sin(TAU * v * 29))
        value = 209 + 19*stitch - 18*yarn + 11*rib + fibre + 6*thread
      } else {
        value = 232 + 8*thread + 9*cross + 9*thread*cross + fibre
          + 4*sin(12*PI*v + sin(TAU*3*u)) + 3*cos(20*PI*u)
      }
      const i = (y * size + x) * 4
      bytes[i] = bytes[i+1] = bytes[i+2] = min(255, max(0, value))
      bytes[i+3] = 255
    }
  }
  const texture = new T.DataTexture(bytes, size, size)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = T.LinearMipMapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.anisotropy = 4
  texture.colorSpace = T.SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

export function linens() {
  const cotton = weave(false)
  const wool = weave(true)
  const cloth = (color, map = cotton) => new T.MeshStandardMaterial({
    color, map, vertexColors: true, roughness: .93,
    bumpMap: map, bumpScale: map === wool ? .46 : .27,
    side: T.DoubleSide
  })
  return {
    graphite: cloth(0x5e585d),
    lining: cloth(0x6a6165),
    back: cloth(0x554f54),
    ivory: cloth(0xf1debf),
    oatmeal: cloth(0xe1c9ad),
    caramel: cloth(0xa68450, wool)
  }
}

// Estimate how much of the sky each point can see along eight directions on
// the cloth. Baked once per surface, this adds depth in creases in both lights.
function shadeFolds(geometry, cols, rows, colors) {
  const p = geometry.attributes.position.array
  const n = geometry.attributes.normal.array
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= cols; col++) {
      const i = 3 * (row * (cols + 1) + col)
      let occlusion = 0
      for (const [dx, dy] of directions) {
        let horizon = 0
        for (let step = 2; step <= 16; step *= 2) {
          const x = col + step*dx, y = row + step*dy
          if (x < 0 || y < 0 || x > cols || y > rows) break
          const j = 3 * (y * (cols + 1) + x)
          const a = p[j]-p[i], b = p[j+1]-p[i+1], c = p[j+2]-p[i+2]
          const d = sqrt(a*a + b*b + c*c)
          if (d < .0001 || d > .34) continue
          const angle = (a*n[i] + b*n[i+1] + c*n[i+2]) / d
          horizon = max(horizon, (angle-.04) * (1-d*1.8))
        }
        occlusion += horizon
      }
      const factor = max(.24, 1 - .27*occlusion)
      colors[i] *= factor
      colors[i+1] *= factor
      colors[i+2] *= factor
    }
  }
}

// u runs down the bed, v across it. The outer surface faces up, even where
// the fabric turns down the footboard and along the two long sides.
export function clothGrid(cols, rows, sample, repeatU, repeatV, reverse = false) {
  const count = (cols + 1) * (rows + 1)
  const vertices = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const uv = new Float32Array(count * 2)
  const triangles = new Uint16Array(cols * rows * 6)
  let k = 0
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= cols; col++) {
      const u = col/cols, v = row/rows
      const {x,y,z,tone = 1} = sample(u,v)
      const i = row * (cols + 1) + col
      vertices[3*i] = x
      vertices[3*i+1] = y
      vertices[3*i+2] = z
      colors[3*i] = colors[3*i+1] = colors[3*i+2] = tone
      uv[2*i] = repeatU * u
      uv[2*i+1] = repeatV * v
      if (row === rows || col === cols) continue
      const a = i, b = i + cols + 1, c = a + 1, d = b + 1
      triangles[k++] = a
      triangles[k++] = reverse ? c : b
      triangles[k++] = reverse ? b : c
      triangles[k++] = c
      triangles[k++] = reverse ? d : b
      triangles[k++] = reverse ? b : d
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
  geometry.setIndex(new T.BufferAttribute(triangles, 1))
  geometry.computeVertexNormals()
  shadeFolds(geometry, cols, rows, colors)
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
  return geometry
}

export function seam(points, radius, closed = false) {
  const path = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(p.x,p.y,p.z)),closed)
  return new T.TubeGeometry(path, points.length*2, radius, 6, closed)
}

function caseSurface(height, width, depth, seed) {
  return (u, v, face = 1) => {
    // Bias the grid towards the pinched, sewn edges of the pillowcase.
    const a = -cos(PI*u), b = -cos(PI*v)
    const s = 1-abs(a), t = 1-abs(b)
    const edge = min(s,t)
    const loft = ((1-a*a)*(1-b*b)) ** .44
    const corner = (a*b)**2
    const gathers = .017*sin(13*b + 3*a + seed)*cos(6*a-4*b) * exp(-s*4)
      + .014*sin(17*a + 5*b + seed) * exp(-t*4)
      - .022*bell(b-.34*a-.13*sin(seed), .077)*exp(-s*2)
      - .016*bell(a+.22*b+.17*cos(seed), .065)*exp(-t*2)
      + .006*sin(14*a+8*b+seed)*cos(7*b+seed)
      - .017*bell(a+.59+.23*b+.06*sin(seed),.062)*bell(b-.6,.45)
      - .013*bell(b-.158+.15*a+.28*sin(seed),.045)*bell(a+.72,.48)
    const x = height*a*(1-.068*(1-b*b)) + .012*(1-a*a)*sin(4*b+seed)
    const z = width*b*(1-.054*(1-a*a)) + .009*(1-b*b)*cos(5*a+seed)
    const caseShape = .033*corner + .021*sin(b*4+seed)*a + .009*cos(5*a+seed)*b
    const piping = .006*bell(edge-.027, .023)
    const y = caseShape + face*(loft*depth + gathers*min(1,edge*19) + piping)
    const tone = (1-.23*bell(edge-.072,.028)) * (.98-.28*bell(a-1,.37))
      * (1-.31*bell(abs(b)-1,.21)) * (1+gathers*3.7)
    return {x,y,z,tone}
  }
}

export function pillows(ctx, bed, textiles) {
  const {group,mesh,mat} = ctx
  const paleCord = mat(0xd6bfa4)
  const darkCord = mat(0x4d4140)
  function pillow(back, side, seed) {
    const halfHeight = back ? .381 : .348
    const halfWidth = back ? .498 : .479
    const fabric = back ? textiles.back : side>0 ? textiles.oatmeal : textiles.ivory
    const cushion = group(bed, back ? .327 : .649, back ? .932 : .892, side*(back ? .49 : .484))
    cushion.rotation.order = 'YXZ'
    cushion.rotation.z = back ? -.995+.039*side : -.727-.057*side
    cushion.rotation.x = (back ? .019 : .049)*side
    cushion.rotation.y = (back ? .03 : -.071)*side
    const sample = caseSurface(halfHeight,halfWidth,back ? .157 : .159,seed)
    mesh(cushion,clothGrid(40,48,sample,1.7,2.3),fabric,0,0,0)
    mesh(cushion,clothGrid(20,24,(u,v)=>sample(u,v,-1),1.7,2.3,true),fabric,0,0,0)
    const perimeter=[]
    for (const edge of [t=>sample(0,t),t=>sample(t,1),t=>sample(1,1-t),t=>sample(1-t,0)]) {
      for(let i=0;i<24;i++) perimeter.push(edge(i/24))
    }
    mesh(cushion,seam(perimeter,.005,true),back?darkCord:paleCord,0,0,0,false)
  }
  pillow(true, -1, 1.3)
  pillow(true, 1, 3.4)
  pillow(false, -1, .4)
  pillow(false, 1, 4.9)
}
