import * as T from 'three'

// Keep the materials identical when React remounts the prototype.
export function randomSequence(seed = 177) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function canvasMap(w,h,draw) {
  const surface = document.createElement('canvas')
  surface.width = w
  surface.height = h
  draw(surface.getContext('2d'),w,h,randomSequence())
  const map = new T.CanvasTexture(surface)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function contactMap() {
  return canvasMap(128,128,(c)=>{
    const g = c.createRadialGradient(64,64,1,64,64,64)
    g.addColorStop(0,'#000f')
    g.addColorStop(.45,'#000a')
    g.addColorStop(.72,'#0004')
    g.addColorStop(1,'#0000')
    c.fillStyle = g
    c.fillRect(0,0,128,128)
  })
}

export function textileMap() {
  const tex = canvasMap(256,256,(c,w,h,r)=>{
    const data=c.createImageData(w,h)
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
      const i=(x+y*w)*4
      const v=214+r()*38+Math.sin((x+y)*Math.PI*.5)*8
      data.data[i]=data.data[i+1]=data.data[i+2]=v
      data.data[i+3]=255
    }
    c.putImageData(data,0,0)
  })
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.repeat.set(3,3)
  return tex
}

function timber(c,w,h,r,base) {
  c.fillStyle=base
  c.fillRect(0,0,w,h)
  for(let i=0;i<h*4;i++){
    const y=r()*h
    const start=r()*w*.95-w*.32
    const slope=(r()-.5)*h*.065
    c.strokeStyle=r()<.55?'rgba(49,14,6,.104)':'rgba(255,202,133,.106)'
    c.lineWidth=r()*1.5
    c.beginPath()
    c.moveTo(start,y)
    c.bezierCurveTo(start+w*.25,y+slope,start+w*.5,y-slope,start+w*(.15+r()),y+slope*.1)
    c.stroke()
  }
}

export function oakMap() {
  return canvasMap(512,128,(c,w,h,r)=>timber(c,w,h,r,'#a76841'))
}
