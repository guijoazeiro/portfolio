import * as T from 'three'
import { canvasMap } from './surfaces.js'
import { moulding } from './moulding.js'
import { veneer } from './woodwork.js'

export const portraitSize={width:1.205,height:1.784}
const {width,height}=portraitSize
const rail=.053,bevel=.008
const paperWidth=width-2*rail,paperHeight=height-2*rail

export { moulding }

export function printLayout(image){
  // Reserve a deeper lower border for the caption, without cropping the photo.
  const ratio=image.width/image.height
  const w=Math.min(paperWidth-.167,(paperHeight-.25)*ratio)
  const h=w/ratio
  return {w,h,y:paperHeight/2-.067-h/2}
}

function mountBoard({w,h,y}){
  const outer=new T.Shape()
  const x0=paperWidth/2,y0=paperHeight/2
  outer.moveTo(-x0,-y0)
  outer.lineTo(x0,-y0)
  outer.lineTo(x0,y0)
  outer.lineTo(-x0,y0)
  outer.closePath()
  const opening=new T.Path()
  const a=w/2+bevel,b=h/2+bevel
  opening.moveTo(-a,y-b)
  opening.lineTo(-a,y+b)
  opening.lineTo(a,y+b)
  opening.lineTo(a,y-b)
  opening.closePath()
  outer.holes.push(opening)
  const board=new T.ShapeGeometry(outer)
  const {position,uv}=board.attributes
  for(let i=0;i<uv.count;i++){
    uv.setXY(i,.5+position.getX(i)/paperWidth,.5+position.getY(i)/paperHeight)
  }
  return board
}

function cottonPaper(){
  return canvasMap(1200,Math.round(1200*paperHeight/paperWidth),(c,w,h,r)=>{
    c.fillStyle='#f0e9d8'
    c.fillRect(0,0,w,h)
    for(let i=0;i<90000;i++){
      c.fillStyle=r()<.5?'#614c3221':'#ffffff68'
      c.fillRect(r()*w,r()*h,1+r()*3,1)
    }
    c.strokeStyle='#28180c21'
    for(let i=0;i<4;i++){
      c.lineWidth=8*(i+1)
      c.strokeRect(0,0,w,h)
    }
    c.fillStyle='#271f1a'
    c.textAlign='center'
    c.font='bold 68px Georgia, serif'
    c.fillText('P E L É',w/2,h-104)
    c.fillStyle='#79532c'
    for(const x of [-278,150])c.fillRect(w/2+x,h-128,128,3)
    c.fillStyle='#382f26'
    c.font='600 29px sans-serif'
    c.fillText('S A N T O S  F. C.    ·    V I L A   B E L M I R O',w/2,h-49)
  })
}

// A thin coating on the glass. With an orthographic lens every viewing
// ray is parallel, so the frame's axes in view space determine the sheen.
function glazing(daylight){
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{daylight},
    vertexShader:`
      varying vec2 surface;
      varying vec3 eye;
      void main(){
        surface=uv;
        eye=vec3(modelViewMatrix[0].z/length(modelViewMatrix[0].xyz),
                 modelViewMatrix[1].z/length(modelViewMatrix[1].xyz),
                 modelViewMatrix[2].z/length(modelViewMatrix[2].xyz));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float daylight;
      varying vec2 surface;
      varying vec3 eye;
      void main(){
        float edge=pow(1.-clamp(eye.z,0.,1.),3.);
        vec2 p=surface-vec2(.86,.86)+eye.xy*.72;
        float sky=1.-smoothstep(.04,.65,length(p*vec2(.85,1.3)));
        float warm=1.-smoothstep(.0,.56,length(surface+eye.xy*.44));
        float lamp=warm*(1.-daylight);
        vec3 tint=mix(vec3(.66,.76,.94),vec3(1.,.50,.17),lamp);
        float amount=.008+.13*edge+(.037+.053*daylight)*sky+.078*lamp;
        gl_FragColor=vec4(tint,amount);
        #include <colorspace_fragment>
      }`
  })
}

export function makePortrait(ctx,room,photo,daylight){
  const {group,box,mat,mesh,panel,ink}=ctx
  const frame=group(room,-3.488,2.526,1.61)
  frame.name='Quadro do Pelé'
  frame.rotation.y=Math.PI/2
  const shadow=canvasMap(384,512,(c,w,h)=>{
    c.shadowColor='#000d'
    c.shadowBlur=18
    c.fillRect(43,39,w-86,h-78)
  })
  const contact=ctx.flat(0x000000,shadow)
  Object.assign(contact,{transparent:true,depthWrite:false,opacity:.72})
  const wallShadow=panel(room,contact,frame.position.x-.06,frame.position.y-.015,frame.position.z,1.56,2.11,Math.PI/2)
  frame.userData.setContact=amount=>{wallShadow.visible=amount>0;contact.opacity=.72*amount}
  box(frame,ink,0,0,-.026,1.16,1.73,.071,.004)
  const walnut=mat(0xaf9481,.45,.035,veneer())
  mesh(frame,moulding(width,height,[
    [.006,-.054],[0,-.049],[0,.044],[.002,.048],[.006,.05],
    [.031,.05],[.038,.046],[.038,.043],[.049,.043],[rail,.04],[rail,.006]
  ]),walnut,0,0,0)
  mesh(frame,moulding(width,height,[
    [.04,.043],[.041,.045],[.045,.045],[.046,.043]
  ]),mat(0xc59a59,.36,.53),0,0,0)

  const layout=printLayout(photo.image)
  const {w,h,y}=layout
  const print=mat(0xe8ebef,.93,0,photo)
  print.emissiveMap=photo
  print.emissive.set(0xffffff)
  print.emissiveIntensity=.16
  panel(frame,print,0,y,.015,w,h).name='Pelé com a camisa do Santos'
  mesh(frame,mountBoard(layout),mat(0xffffff,.95,0,cottonPaper()),0,0,.023)
  mesh(frame,moulding(w+2*bevel,h+2*bevel,[[0,.023],[bevel,.015]]),
    mat(0xe5d7be,.93),0,y,0)
  panel(frame,glazing(daylight),0,0,.034,paperWidth,paperHeight)
  for(const part of frame.children)part.userData.movable=true
}
