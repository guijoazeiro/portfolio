import { canvasMap } from './surfaces.js'

const { sin, cos, PI } = Math

// The leaf runs from its petiole at (256, 84) to the tip. Keep the cuts
// and lateral veins in this same coordinate space as the blade bends.
export function heartLeafMap(split) {
  return canvasMap(512,512,(c,w,h,r)=>{
    const gradient=c.createLinearGradient(0,0,0,h)
    gradient.addColorStop(0,split?'#96bc56':'#b2cd4d')
    gradient.addColorStop(.31,split?'#568638':'#73982d')
    gradient.addColorStop(.74,split?'#38682d':'#3f701f')
    gradient.addColorStop(1,split?'#74a23e':'#9fb53a')
    c.fillStyle=gradient
    c.beginPath()
    c.moveTo(256,84)
    c.bezierCurveTo(177,-38,30,14,18,150)
    c.bezierCurveTo(4,314,151,382,256,505)
    c.bezierCurveTo(339,390,513,290,491,143)
    c.bezierCurveTo(478,16,338,-35,256,84)
    c.fill()
    c.clip()
    for(const side of [-1,1]){
      c.save()
      c.translate(256,0)
      c.scale(side,1)
      // Variation between the two sides of the central fold.
      const half=c.createLinearGradient(0,0,236,0)
      half.addColorStop(0,'#182a10aa')
      half.addColorStop(.12,side<0?'#bdd97438':'#142e101c')
      half.addColorStop(.9,'#26421233')
      half.addColorStop(1,'#d5e47855')
      c.fillStyle=half
      c.fillRect(0,0,256,h)
      for(let i=0;i<8;i++){
        const y=99+46*i+side*5
        const dy=-122+38*i
        c.beginPath()
        c.moveTo(0,y)
        c.bezierCurveTo(72,y+dy*.08,158,y+dy*.76,256,y+dy)
        c.strokeStyle='#21391842'
        c.lineWidth=9
        c.stroke()
        c.strokeStyle='#e5f39887'
        c.lineWidth=split?2.6:3.5
        c.stroke()
      }
      if(split){
        c.globalCompositeOperation='destination-out'
        c.fillStyle='#000'
        for(let i=0;i<5;i++){
          const y=130+54*i+side*9
          const x=57+37*r()
          const end=y-83+i*58
          c.beginPath()
          c.moveTo(265,end-12)
          c.bezierCurveTo(192,end-9,x+38,y-13,x,y)
          c.bezierCurveTo(x+23,y+5,190,end+18,265,end+20)
          c.fill()
          if(i<3){
            c.beginPath()
            c.ellipse(x-30,y+2,6+r()*3,13+r()*5,.92+i*.49,0,2*PI)
            c.fill()
          }
        }
      } else {
        c.fillStyle='#ecdf7060'
        for(let i=0;i<20;i++){
          const x=28+r()*171, y=62+305*r()
          c.beginPath()
          c.ellipse(x,y,4+r()*8,7+r()*36,.8+y*.0024,0,2*PI)
          c.fill()
        }
      }
      c.restore()
    }
    c.fillStyle='#c3d66ca8'
    c.beginPath()
    c.moveTo(250,82)
    c.lineTo(262,82)
    c.lineTo(256,486)
    c.fill()
  })
}

// Broken transverse bands over fine longitudinal fibres, with a narrow
// lime edge. UV offsets give each upright blade its own band pattern.
export function swordMap(){
  return canvasMap(128,512,(c,w,h,r)=>{
    const image=c.createImageData(w,h)
    const fibre=Array.from({length:w},()=>9*(r()-.5))
    for(let y=0;y<h;y++) for(let x=0;x<w;x++){
      const u=x/w, v=y/h, i=4*(x+w*y)
      const wave=y*.385+1.2*sin(12*u+22*v)+.79*sin(22*u-66*v)+.24*sin(52*u+21*v)
      const band=sin(wave)+.53*cos(2.5*wave)+.41*sin(y*.145+6*u)
      const pale=Math.min(1,Math.max(0,.41+.34*band+.42*(r()-.5)))
      const edge=Math.min(u,1-u)+.009*cos(v*31+u*8)+.008*sin(v*12)
      const margin=Math.max(0,Math.min(1,(.067-edge)*78))
      const grain=fibre[x]+r()*12-6
      image.data[i]=37+78*pale+margin*123+grain
      image.data[i+1]=77+85*pale+margin*79+grain
      image.data[i+2]=44+57*pale-margin*21+grain
      image.data[i+3]=255
    }
    c.putImageData(image,0,0)
  })
}
