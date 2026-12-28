import * as T from 'three'
import { canvasMap } from './surfaces.js'

// Widths and gaps are in key units. The navigation column shares the
// inverted T's rightmost column, with the encoder directly above it.
const pitch=.05
const rows=[
  ['ESC',.9,'F1','F2','F3','F4',.4,'F5','F6','F7','F8',.4,'F9','F10','F11','F12'],
  ['~','1 !','2 @','3 #','4 $','5 %','6 ^','7 &','8 *','9 (','0 )','- _','= +',['←',2],.25,'DEL'],
  [['TAB',1.5],...'QWERTYUIOP','[',']',['\\',1.5],.25,'PU'],
  [['CAPS',1.75],...'ASDFGHJKL',';',"'",['↵',2.25],.25,'PD'],
  [['SHIFT',2.25],...'ZXCVBNM',',','.','/',['SHIFT',1.75],.25,'↑','END'],
  [['CTRL',1.25],['WIN',1.25],['ALT',1.25],['SPACE',6.25],['FN',1.25],['CTRL',1.25],.75,'←','↓','→']
]
const tones=[0xd4d5d8,0xb2b5b9,0x92969c,0x797d85,0x62666e,0x484c55]

export function keyLayout(){
  const keys=[]
  rows.forEach((row,i)=>{
    const z=(i===0?-2.7:i-2.3)*pitch
    let left=-8.125
    for(const entry of row){
      if(typeof entry==='number'){
        left+=entry
        continue
      }
      const [label,units]=Array.isArray(entry)?entry:[entry,1]
      keys.push({label,row:i,x:(left+units/2)*pitch,z,width:units*pitch})
      left+=units
    }
  })
  return keys
}

// Loft all caps into one mesh. Rounded skirts taper towards a rolled lip,
// then down into a shallow dish. The spacebar has a convex crown instead.
export function keycaps(keys){
  const position=[],colors=[],indices=[]
  const sides=16
  for(const key of keys){
    const {x,z,width,row,label}=key
    const tone=new T.Color(tones[row])
    const high=[.036,.034,.032,.031,.032,.033][row]
    const start=position.length/3
    function ring(inset,y,light){
      const first=position.length/3
      const a=width/2-inset,b=pitch/2-inset,r=.004
      for(let i=0;i<sides;i++){
        const quadrant=Math.floor(i/4)
        const angle=(quadrant+i%4/3)*Math.PI/2
        const dx=(quadrant===0||quadrant===3?a-r:r-a)+r*Math.cos(angle)
        const dz=(quadrant<2?b-r:r-b)+r*Math.sin(angle)
        position.push(x+dx,y,z+dz)
        colors.push(tone.r*light,tone.g*light,tone.b*light)
        if(first===start)continue
        const curr=first+i,next=first+(i+1)%sides
        indices.push(curr-sides,curr,next, curr-sides,next,next-sides)
      }
    }
    ring(.002,.004,.27)
    ring(.002,.009,.37)
    ring(.005,high-.003,.56)
    ring(.006,high-.001,.91)
    ring(.008,high,1)
    const center=position.length/3
    position.push(x,high+(label==='SPACE'?.0015:-.0014),z)
    colors.push(tone.r,tone.g,tone.b)
    for(let i=0;i<sides;i++){
      indices.push(center,center-sides+(i+1)%sides,center-sides+i)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

// One transparent atlas for the white side-printed legends. The key tops
// remain blank, including at high viewing angles.
function legends(ctx,plate,keys){
  const pos=[],uv=[],index=[]
  const cols=10,rows=Math.ceil(keys.length/cols)
  const map=canvasMap(cols*112,rows*48,c=>{
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillStyle='#fff'
    keys.forEach(({label,x,z,width},i)=>{
      const col=i%cols,row=Math.floor(i/cols)
      const u=col*112+56,v=row*48+24
      c.font='bold 40px sans-serif'
      if(label==='SPACE')c.fillRect(u-45,v-3,90,6)
      else {
        c.save()
        c.translate(u,v)
        c.scale(label.length===1?1.35:1,1)
        c.fillText(label,0,0,101)
        c.restore()
      }
      const half=Math.min(.024,width*.34)
      pos.push(x-half,.01,z+.0235, x+half,.01,z+.0235,
        x+half,.024,z+.0215, x-half,.024,z+.0215)
      const l=col/cols,r=(col+1)/cols,t=1-row/rows,b=1-(row+1)/rows
      uv.push(l,b,r,b,r,t,l,t)
      const p=i*4
      index.push(p,p+1,p+2,p,p+2,p+3)
    })
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(index)
  const light=ctx.flat(0xffffff,map)
  light.transparent=true
  light.depthWrite=false
  ctx.mesh(plate,geometry,light,0,0,0,false)
}

function encoder(ctx,plate){
  const knob=ctx.group(plate,.373,0,-.135)
  const aluminum=ctx.mat(0xd0d1d2,.26,.57)
  ctx.cylinder(knob,ctx.ink,0,.004,0,.035,.008)
  ctx.cylinder(knob,ctx.black,0,.018,0,.031,.024)
  ctx.cylinder(knob,aluminum,0,.031,0,.031,.005)
  ctx.cylinder(knob,ctx.iron,0,.034,0,.025,.002)
  ctx.mesh(knob,new T.TorusGeometry(.029,.0019,6,40),aluminum,0,.033,0).rotation.x=Math.PI/2
}

function lead(ctx,desk,top){
  // The lead bends down over the stitched edge and passes to the left
  // of the centre stand, disappearing into the rear cable tray.
  const cable=ctx.group(desk,-.462,top,0)
  cable.name='Cabo do teclado'
  const path=new T.CatmullRomCurve3([
    [0,.044,.091],[-.006,.044,.057],[-.041,.027,.004],
    [-.136,.007,-.06],[-.224,.006,-.159],[-.255,.006,-.29],[-.25,.004,-.398]
  ].map(p=>new T.Vector3(...p)))
  ctx.mesh(cable,new T.TubeGeometry(path,44,.0056,8),ctx.ink,0,0,0)
  ctx.box(cable,ctx.black,0,.044,.103,.026,.016,.038,.004)
  ctx.cylinder(cable,ctx.black,0,.044,.081,.009,.022).rotation.x=Math.PI/2
  ctx.cylinder(cable,ctx.ink,-.25,.003,-.398,.025,.006)
}

export function makeKeyboard(ctx,desk,padTop,top){
  const {group,box,shade,mat,mesh}=ctx
  const board=group(desk,-.252,padTop,.285)
  board.name='Teclado mecânico'
  shade(board,0,.001,0,1.056,.537,.82)
  const shell=mat(0x25262b,.54,.19)
  box(board,ctx.ink,0,.011,0,.856,.022,.35,.009)
  const plate=group(board,0,.038,0)
  plate.rotation.x=.053
  box(plate,shell,0,-.015,0,.862,.028,.354,.011)
  box(plate,ctx.ink,0,-.004,0,.855,.006,.347,.003)
  box(plate,ctx.iron,0,-.001,0,.844,.004,.339,.002)
  const keys=keyLayout()
  const white=ctx.flat(0xffffff)
  // Diffusers are just visible below the skirt of each key, never RGB.
  for(const key of keys)box(plate,white,key.x,.002,key.z,key.width-.0015,.004,pitch-.0015)
  box(plate,white,-.334,.002,-.135,.004,.002,.039,.001)
  const pbt=mat(0xffffff,.61)
  pbt.vertexColors=true
  mesh(plate,keycaps(keys),pbt,0,0,0)
  legends(ctx,plate,keys)
  encoder(ctx,plate)
  lead(ctx,desk,top)
}
