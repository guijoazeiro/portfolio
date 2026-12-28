import { canvasMap } from './surfaces.js'
import surfaces from './surfaces.js?raw'
import windowView from './windowView.js?raw'
import { dependencies } from '../package.json'

// Small, distinct views of this very room's source. They are drawn just once,
// so orbiting and changing the light never re-rasterize the editors.
const views = [
  { name:'surfaces.js', source:surfaces, start:'export function canvasMap', explorer:true },
  { name:'windowView.js', source:windowView, start:'export function windowView' }
]
const files = [
  'App.jsx','bed.js','chair.js','computer.js','daylight.js','desk.js',
  'football.js','model.js','monitors.js','studio.js','surfaces.js','windowView.js'
]

function tokenColor(word, next) {
  if(word.startsWith('//'))return '#7494af'
  if(/^['"]/.test(word))return '#a6e3ad'
  if(/^(const|let|function|return|export|new|for|if|void|varying|uniform|float|vec[234])$/.test(word))return '#ef98c4'
  if(/^[0-9.]/.test(word))return '#ffbb80'
  if(next==='(')return '#86d4ff'
  if(/^[A-Z]/.test(word))return '#f9d890'
  if(/^[a-z]/.test(word))return '#a4e5db'
  return '#cbc2f8'
}

// A full-screen Zsh session with an ANSI-style initials banner.
function terminal({rect,label},w,h){
  rect(0,0,w,h,'#0d1220')
  rect(0,0,w,42,'#242b3b')
  label('>_   quarto  —  zsh',w/2-127,29,'#c3d0e8',23)
  const banner=[
    ' █████   ██████',
    '██   ██     ██ ',
    '██          ██ ',
    '██  ███     ██ ',
    '██   ██  ██ ██ ',
    ' █████    ███  '
  ]
  const colors=['#83e6cb','#70e1df','#6ec9ed','#7ab5fe','#98a3ff','#bd9eff']
  banner.forEach((line,i)=>label(line,48,100+i*34,colors[i],34))
  label('guilherme@quarto',420,104,'#99ded3',35)
  label('──────────────────────',420,133,'#52647b',28)
  label('Shell',420,176,'#93c7ff',30)
  label('zsh',585,176,'#e0e6ee',30)
  label('Stack',420,220,'#93c7ff',30)
  label('React + Three.js',585,220,'#e0e6ee',30)
  const swatches=['#414861','#eb8295','#8cd6a4','#f5c880','#80b0ff','#bea0ff','#85d9da','#dce3f4']
  swatches.forEach((color,i)=>rect(420+i*49,247,49,26,color))
  label('➜',39,348,'#81e5bb',46)
  label('quarto',105,346,'#81caff',38)
  label('npm run dev',288,346,'#f0eadf',38)
  label('> quarto@0.0.0 dev',43,406,'#a2aec6',30)
  label('> vite',43,445,'#a2aec6',30)
  label('VITE v'+dependencies.vite,82,510,'#9ceaa5',33)
  label('ready',345,510,'#e2e9fd',32)
  label('➜  Local:',81,562,'#94dcbb',32)
  label(window.location.origin+'/',293,562,'#8abaff',32)
  label('➜  press h + enter to show help',81,609,'#8492ab',29)
}

export function monitorMap(index){
  const view=views[index]
  return canvasMap(1152,648,(c,w,h)=>{
    function rect(x,y,width,height,color){
      c.fillStyle=color
      c.fillRect(x,y,width,height)
    }
    function label(text,x,y,color,size=20){
      c.font='bold '+size+'px monospace'
      c.fillStyle=color
      c.fillText(text,x,y)
    }
    if(index===2){
      terminal({rect,label},w,h)
      return
    }
    const lines=view.source.split('\n')
    const first=lines.findIndex(line=>line.includes(view.start))
    const left=view.explorer?273:44
    const bottom=h-28
    rect(0,0,w,h,'#141a27')
    rect(0,0,w,31,'#252d40')
    for(const [i,color] of ['#ee887e','#f3c478','#80d7b2'].entries()){
      c.fillStyle=color
      c.beginPath()
      c.arc(20+i*22,16,6,0,2*Math.PI)
      c.fill()
    }
    label(view.name+' — quarto',w/2-97,22,'#a3b1c7',16)
    rect(0,31,44,h,'#222b3b')
    for(const [row,icon] of ['▤','⌕','⑂','▷','⊞'].entries()){
      label(icon,11,69+row*52,row?'#7f8ba3':'#d8e8ff',26)
    }
    rect(0,36,3,45,'#8fceff')
    if(view.explorer){
      rect(44,31,left-44,h,'#191f2f')
      label('EXPLORER',62,60,'#aebad2',17)
      label('⌄ QUARTO',57,97,'#d2d6e4')
      label('  ⌄ src',57,131,'#a6c6e4')
      files.forEach((file,i)=>{
        const y=166+i*35
        if(view.name===file)rect(44,y-24,left-44,33,'#354665')
        label(file.endsWith('jsx')?'⚛':'JS',94,y,'#eac275',16)
        label(file,125,y,'#b1c7dd',17)
      })
    }
    rect(left,31,w-left,43,'#101521')
    rect(left,31,232,43,'#1e293c')
    rect(left,31,232,3,'#7ac9ff')
    label('JS',left+13,59,'#efc06f',17)
    label(view.name+'  ×',left+47,59,'#d9eaff',18)
    label('JS  '+views[1-index].name,left+254,59,'#8795ac',17)
    const startX=left+72, row=28, font=22
    c.font='bold '+font+'px monospace'
    const step=c.measureText('M').width
    const minimap=w-83
    c.save()
    c.beginPath()
    c.rect(left,74,minimap-left-5,bottom-74)
    c.clip()
    for(let i=0;i<Math.floor((bottom-82)/row);i++){
      const line=lines[first+i]||''
      const y=101+i*row
      if(i===5+index)rect(left,y-22,w-left,row,'#25344a')
      label(String(first+i+1).padStart(3),left+12,y,'#687f98',18)
      for(const token of line.matchAll(/\/\/.*|'[^']*'|[\w.]+|[^\s]/g)){
        const word=token[0], next=line[token.index+word.length]
        label(word,startX+token.index*step,y,tokenColor(word,next),font)
      }
    }
    c.restore()
    // The minimap follows the same lines as the editor, even at oblique angles.
    const offset=Math.max(first-15,0)
    rect(minimap,83+4*(first-offset),76,76,'#283448')
    lines.slice(offset,offset+Math.floor((bottom-89)/4)).forEach((line,i)=>{
      const indent=line.search(/\S/)
      if(indent>=0)rect(minimap+indent,84+i*4,Math.min(74-indent,line.length-indent),2,i%4?'#567896':'#977f9e')
    })

    rect(0,h-28,w,28,'#155586')
    label('  ⑂  quarto     ✓ 0',10,h-8,'#d2eaff',17)
    label('Spaces: 2    UTF-8    {} JavaScript',w-397,h-8,'#d2eaff',16)
    const sheen=c.createLinearGradient(0,0,w*.85,h*.46)
    sheen.addColorStop(0,'#abd9ff20')
    sheen.addColorStop(.39,'#8abfff08')
    sheen.addColorStop(1,'#84a3da00')
    rect(0,0,w,h,sheen)
  })
}
