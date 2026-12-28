import {experiences,projects,tabs,initialTab,initialJob,period} from './portfolioContent.js'

// Low-resolution preview on the physical display while the camera is moving.
// The tab and opened company come from the same session as the readable view.
export function drawPortfolio(canvas,tab=initialTab,expanded=initialJob){
  const c=canvas.getContext('2d')
  const {width:w,height:h}=canvas
  function rect(x,y,width,height,color){
    c.fillStyle=color
    c.fillRect(x,y,width,height)
  }
  function text(value,x,y,size,color,font='monospace'){
    c.fillStyle=color
    c.font=size+'px '+font
    c.fillText(value,x,y)
  }
  const surface='#131a28',blue='#81caff',white='#e5ebfa',muted='#a2b2cb'
  rect(0,0,w,h,surface)
  rect(0,0,w,36,'#252d40')
  ;['#ee887e','#f3c478','#80d7b2'].forEach((color,i)=>{
    c.fillStyle=color
    c.beginPath()
    c.arc(22+i*21,18,6,0,Math.PI*2)
    c.fill()
  })
  text(tab.file+' — guilherme',430,24,16,muted)
  rect(0,36,w,51,'#0e1420')
  tabs.forEach((file,i)=>{
    const x=i*268
    if(file===tab){
      rect(x,36,268,51,surface)
      rect(x,36,268,3,blue)
    }
    text('M↓',x+20,68,18,blue)
    text(file.file,x+62,68,20,file===tab?white:muted)
  })
  text('#',46,144,34,blue)
  text(tab.heading,82,144,34,white,'system-ui')
  let y=166
  if(tab.id==='experience'){
    for(const job of experiences){
      const open=job.id===expanded
      rect(45,y,w-90,1,'#354054')
      text(open?'⌄':'›',49,y+39,27,blue)
      text(job.company,96,y+39,23,white,'system-ui')
      text(job.role,552,y+39,18,muted)
      text(period(job),931,y+39,18,muted)
      y+=64
      if(open){
        for(const point of job.bullets){
          text('–',94,y+17,19,'#78d6c1')
          text(point,121,y+17,18,'#c5d1e5','system-ui')
          y+=33
        }
        y+=13
      }
    }
  }else{
    for(const project of projects){
      rect(45,y,w-90,1,'#354054')
      text('▤',48,y+36,24,blue)
      text(project.title,98,y+36,23,white,'system-ui')
      text(project.description,98,y+67,19,muted,'system-ui')
      text(project.technologies.join('   '),98,y+94,16,'#84dacb')
      text('GitHub ↗',996,y+42,18,blue)
      y+=113
    }
  }
  rect(0,h-29,w,29,'#155586')
  text('⑂  quarto',21,h-9,17,white)
  text('UTF-8     Markdown',w-203,h-9,16,white)
}
