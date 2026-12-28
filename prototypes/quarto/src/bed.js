import * as T from 'three'
import { bell, clothGrid, linens, pillows, seam } from './bedLinen'
import { randomSequence } from './surfaces'

const { sin, cos, PI, hypot, sign, abs, max, min, atan2 } = Math
const smooth = T.MathUtils.smoothstep

// Material coordinates are measured on the flat cloth. As it reaches the
// mattress it turns through a quarter-circle, then hangs under gravity.
function drape(x,z,extra = 0) {
  const foot = max(0,x-2.82)
  const side = max(0,abs(z)-.84)
  const reach = hypot(foot,side)
  const nx = reach ? foot/reach : 0
  const nz = reach ? sign(z)*side/reach : 0
  const angle = min(PI/2,reach/.25)
  const down = sin(angle), up = cos(angle)
  const hanging = max(0,reach-.25*PI/2)
  const corner = 2 * nx * abs(nz)

  // Soft batting holds its shape across the mattress. Let the fabric gather
  // at the free edges, with just a shallow crease trailing off the cuff.
  const crown = .018*bell(z,.84) + .006*cos(3*z+.7*x)
  const crease = x-1.67+.16*z+.052*sin(2.9*z)
  const tuck = (.014*bell(crease,.164)-.008*bell(crease-.16,.098))*bell(z-.18,.82)
  const sideFold = .017*bell(x-1.64+.18*reach,.16) - .011*bell(x-1.84+.21*reach,.13)
  const footFold = .009*sin(5*z+.8*reach) + .006*cos(8*z-.4)
  const fan = corner * (.024 + .017*sin(7*atan2(side,foot)+reach))
  const folds = (crown+tuck)*up + down*(.024+sideFold*abs(nz)+footFold*nx+fan)
    + hanging*(.086+.035*corner)
  const rise = folds + extra
  const arc = (.25+rise)*down
  const bottom = hanging * (1-.23*corner) + .25*(1-up)
  return {
    x:x-foot+arc*nx,
    y:.796+rise*up-bottom + down*(.006*sin(4*x-z)+.004*cos(5*z+2*x)),
    z:z-sign(z)*side+arc*nz,
    tone: (1 + min(.08,folds*2.1)) * (1-.33*down-.57*hanging)
  }
}

const cuffEdge = z => 1.406 + .024*sin(2.3*z+.36) + .029*z
const throwStart = z => 2.19 + .066*sin(3*z+.7) + .029*sin(7.5*z-.8)
const throwEnd = z => 3.25 + .05*sin(3.9*z+.3) + .024*cos(7*z) + .046*z

function duvet(u,v) {
  const z = (2*v-1)*(1.506+.014*cos(5*u)+.005*sin(12*u))
  const left = .979 + .018*cos(2.45*z) + .009*z
  const right = 3.542 + .013*sin(3.7*z) + .007*z
  const x = left + u*(right-left)
  const edge = min(1-u,v,1-v)
  const pt = drape(x,z,-.009*bell(edge,.01))
  const cuffShade = 1-.77*bell(x-cuffEdge(z)+.018,.09)
  const knitShade = 1-.61*bell(x-throwStart(z)+.023,.072)-.62*bell(x-throwEnd(z),.103)
  pt.tone *= cuffShade * knitShade * (1-.22*bell(edge,.016))
  return pt
}

// A closed, asymmetric roll of batting: a soft lip above the sheet and a
// recessed return where it meets the rest of the duvet.
function cuff(u,v) {
  const theta = u*PI*2
  const z = (v*2-1)*(1.418+.024*cos(theta+1.3))
  const rim = cuffEdge(z)
  const x = rim - .239 + .239*cos(theta) + .004*sin(2*theta+3*z)
  const crease = .005*cos(4*z+theta) - .007*bell(z-.54+.12*cos(theta),.16)
  const taper = 1-.84*smooth(abs(z),1.21,1.43)
  const shape = sin(theta) * (.069 + .005*cos(2.9*z))*taper + .045
  const pt = drape(x,z,shape+crease)
  pt.tone *= (.806+.193*sin(theta))*(1+2*crease)
  return pt
}

function blanket(u,v) {
  const z = (2*v-1)*(1.574+.048*cos(5*u)+.024*sin(11*u+.1)-.046*u*u)
  const x = throwStart(z)*(1-u) + throwEnd(z)*u
  const wave = u + .035*sin(4*z) + .015*cos(7*z+.2) + .027*z
  const ribs = .047*bell(wave-.108,.045) + .088*bell(wave-.319,.064)
    + .032*bell(wave-.525+.044*z,.051) + .023*bell(wave-.76,.079)
    + .029*bell(wave-.422-.098*z,.038)*bell(z-.49,.64)
  const ripples = .006*cos(36*wave+6*z)+.009*sin(17*z+4*u)+.005*cos(28*z-5*u)
  const hem = min(u,1-u,2*v,2*(1-v))
  const rise = .042 + ribs + ripples + .012*bell(hem-.016,.012)
  const pt = drape(x,z,rise)
  pt.tone *= (.93 + ribs*1.47 - .15*bell(hem-.042,.012) + ripples*4)
    * (1-.34*bell(wave-.23,.036) - .31*bell(wave-.407,.037))
  return pt
}

function contour(surface, coordinates, count) {
  return Array.from({length:count+1},(_,i)=>surface(...coordinates(i/count)))
}

// Model all tassels in one mesh. Each strand begins exactly on the hem and
// drops from its own attachment point, including around the rounded corners.
function fringe() {
  const random = randomSequence(131)
  const xyz = [], indices = [], tones = []
  function tassel(p, outX, outZ, length) {
    const first = xyz.length/3
    const sway = random()*.019-.0095
    const color = .47+random()*.5
    const width = .0042+.002*random()
    for(let i=0;i<4;i++){
      const t = i/3
      const radius = width * (1-.46*t)
      const off = .013*Math.sin(t*PI/2)
      for(let j=0;j<5;j++){
        const a = j*2*PI/5
        xyz.push(p.x+off*outX+cos(a)*radius+sway*t*t, p.y-t*length,
          p.z+off*outZ+sin(a)*radius+sway*t)
        const tone = color*(.88+.12*cos(a))
        tones.push(tone,tone,tone)
        if(i===0) continue
        const f = first + 5*(i-1)
        const current = f+j, next = f+(j+1)%5
        indices.push(current,next,current+5,current+5,next,next+5)
      }
    }
  }
  for(let i=0;i<141;i++){
    const v = (i+.5)/141
    tassel(blanket(1,v),1,2*v-1,(.073+.041*random())*(1-.45*abs(2*v-1)**6))
  }
  for(const edge of [0,1]){
    for(let i=0;i<58;i++){
      tassel(blanket((i+.5)/58,edge),0,edge*2-1,.054+.045*random())
    }
  }
  const g = new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(tones,3))
  g.computeVertexNormals()
  return g
}

function frame(ctx, bed) {
  const {box,shade,darkwood,walnut,wood,fabric,mat} = ctx
  const base = wood(0x9f775c)
  const recess = mat(0x211614)
  shade(bed,1.47,.004,0,4.37,3.06,.94)
  shade(bed,1.37,.005,0,3.87,2.96,.82)
  box(bed,recess,1.468,.09,0,2.728,.167,1.875,.03)
  for(const x of [.187,2.78])for(const z of [-.929,.929]){
    box(bed,base,x,.092,z,.159,.178,.132,.015)
    shade(bed,x,.008,z,.366,.319,.79)
  }
  box(bed,darkwood,1.48,.2,0,2.94,.18,2.028,.022)
  box(bed,recess,1.48,.288,0,2.923,.03,2.011,.009)
  box(bed,walnut,1.48,.33,0,2.963,.071,2.06,.012)
  // The upholstered centre sits inside the walnut headboard.
  box(bed,base,.036,.67,0,.109,1.079,2.067,.026)
  box(bed,fabric(0x4c4241),.108,.771,0,.091,.787,1.979,.043)
  box(bed,fabric(0xd8c7b2),1.521,.504,0,2.886,.319,1.984,.107)
  shade(bed,.40,.668,0,1.14,2.23,.69)
  shade(bed,.873,.671,0,.538,2.24,.76)
  shade(bed,2.956,.007,0,.978,3.176,.76)
  for (const z of [-1,1]) shade(bed,3.05,.006,z,.852,.927,.78)
}

export function makeBed(ctx) {
  const {scene,group,mesh,mat} = ctx
  const bed = group(scene,-3.48,0,1.397)
  bed.name = 'Cama'
  const fabric = linens()
  frame(ctx,bed)
  pillows(ctx,bed,fabric)

  const edgeCord = mat(0x4c4142)
  const binding = mat(0x735331)
  const tassels = mat(0x9c7746)
  tassels.vertexColors = true
  function add(geometry,material,cast=true){
    return mesh(bed,geometry,material,0,0,0,cast)
  }
  add(clothGrid(140,150,duvet,6,6.5),fabric.graphite)
  add(clothGrid(44,128,cuff,2.2,6.3,true),fabric.lining)
  add(clothGrid(84,168,blanket,3.91,10.86),fabric.caramel)
  for (const edge of [0,1]){
    add(seam(contour(duvet,t=>[t,edge],86),.012),edgeCord,false)
    add(seam(contour(cuff,t=>[t,edge],48),.01),edgeCord,false)
    add(seam(contour(blanket,t=>[t,edge],54),.012),binding,false)
    add(seam(contour(blanket,t=>[edge,t],104),.009),binding,false)
  }
  add(seam(contour(duvet,t=>[1,t],86),.012),edgeCord,false)
  add(seam(contour(cuff,t=>[.046,t],94),.006),edgeCord,false)
  add(fringe(),tassels,false)
}
