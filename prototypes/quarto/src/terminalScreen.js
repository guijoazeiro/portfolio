import {initialLines} from './terminal.js'

export const banner=[
  ' █████   ██████',
  '██   ██     ██ ',
  '██          ██ ',
  '██  ███     ██ ',
  '██   ██  ██ ██ ',
  ' █████    ███  '
]
export const colors=['#83e6cb','#70e1df','#6ec9ed','#7ab5fe','#98a3ff','#bd9eff']
export const swatches=['#414861','#eb8295','#8cd6a4','#f5c880','#80b0ff','#bea0ff','#85d9da','#dce3f4']
export const ink={command:'#f0eadf',output:'#d3ddf2',status:'#9ceaa5',hint:'#98aaca',error:'#ff93a4'}

// A snapshot for the angled LCD. The focused screen uses selectable text.
// Redraw this texture only on leaving the terminal, never on a keystroke.
export function drawTerminal(canvas,lines=initialLines,input=''){
  const c=canvas.getContext('2d')
  function rect(x,y,w,h,color){
    c.fillStyle=color
    c.fillRect(x,y,w,h)
  }
  function label(text,x,y,color,size){
    c.font='bold '+size+'px monospace'
    c.fillStyle=color
    c.fillText(text,x,y)
  }
  const rows=lines.slice(-11).flatMap(({kind,text})=>text.split('\n').map(text=>({kind,text}))).slice(-11)
  const spacing=47
  const scroll=Math.max(0,343+rows.length*spacing-608)
  rect(0,0,1152,648,'#0d1220')
  if(scroll<238){
    c.save()
    c.translate(0,-scroll)
    banner.forEach((line,i)=>label(line,48,100+i*34,colors[i],34))
    label('guilherme@quarto',420,104,'#99ded3',35)
    label('──────────────────────',420,133,'#52647b',28)
    label('Shell',420,176,'#93c7ff',30)
    label('zsh',585,176,'#e0e6ee',30)
    label('Stack',420,220,'#93c7ff',30)
    label('React + Three.js',585,220,'#e0e6ee',30)
    swatches.forEach((color,i)=>rect(420+i*49,247,49,26,color))
    c.restore()
  }
  rect(0,0,1152,42,'#242b3b')
  label('>_   quarto  —  zsh',449,29,'#c3d0e8',23)
  let y=343-scroll
  function prompt(text){
    label('➜',45,y,'#81e5bb',38)
    label('quarto',95,y,'#81caff',32)
    label(text.slice(0,45),234,y,ink.command,32)
  }
  for(const {kind,text} of rows){
    if(kind==='command')prompt(text)
    else label(text,48,y,ink[kind],30)
    y+=spacing
  }
  prompt(input+'█')
}
