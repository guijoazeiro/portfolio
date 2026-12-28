import {folders,initialFile} from './skillsContent.js'

const syntax={
  comment:'#8298b6',literal:'#a6e3ad',keyword:'#e79bc9',number:'#ffba84',
  func:'#88d5ff',name:'#f9d890',value:'#b6c8ee',symbol:'#cfc6f6'
}

export function tokenize(line){
  if(/^\s*(\/\/|#|--|\/\*)/.test(line))return [{text:line,color:syntax.comment}]
  const parts=line.match(/"[^"]*"|'[^']*'|[\w$]+|\s+|./gu)??[]
  return parts.map((text,i)=>{
    let kind='symbol'
    if(/^['"]/.test(text))kind='literal'
    else if(/^(const|let|function|return|from|import|export|async|await|type|for|in|def|func|package|public|class|record|new|SELECT|FROM|WHERE|JOIN|AS|ON|BY|ORDER|GROUP|TOP|DESC|WORKDIR|RUN|CMD|COPY|USER|EXPOSE)$/.test(text))kind='keyword'
    else if(/^\d/.test(text))kind='number'
    else if(parts[i+1]==='(')kind='func'
    else if(/^[A-Z]/.test(text))kind='name'
    else if(/^[\w$]/.test(text))kind='value'
    return {text,color:syntax[kind]}
  })
}

export function drawSkills(canvas,selected=initialFile,expanded=[selected.folder]){
  const c=canvas.getContext('2d')
  const {width:w,height:h}=canvas
  function rect(x,y,width,height,color){
    c.fillStyle=color
    c.fillRect(x,y,width,height)
  }
  function label(text,x,y,color,size=19){
    c.font=size+'px monospace'
    c.fillStyle=color
    c.fillText(text,x,y)
  }
  const blue='#86caff',white='#e0e6f3',muted='#a3b3cc'
  rect(0,0,w,h,'#131a28')
  rect(0,0,w,36,'#252d40')
  for(const [i,color] of ['#ee887e','#f3c478','#80d7b2'].entries()){
    c.fillStyle=color
    c.beginPath()
    c.arc(22+i*21,18,6,0,2*Math.PI)
    c.fill()
  }
  label(selected.file+' — habilidades',451,24,muted,16)
  rect(0,36,301,h,'#192234')
  label('EXPLORADOR',23,70,muted,17)
  const rows=folders.flatMap(group=>[group,...(expanded.includes(group.name)?group.files:[])])
  const offset=Math.max(0,rows.indexOf(selected)-10)
  rows.slice(offset,offset+13).forEach((row,i)=>{
    const y=114+i*40
    if(row===selected)rect(0,y-27,301,39,'#274569')
    if(row.files){
      label(expanded.includes(row.name)?'⌄':'›',20,y,muted,23)
      rect(52,y-15,21,15,row.color)
      rect(52,y-19,10,5,row.color)
      label(row.name,86,y,white,21)
    }else{
      label('◆',78,y,row.color)
      label(row.file,105,y,white)
    }
  })
  rect(301,36,w-301,52,'#0e1420')
  rect(301,36,254,52,'#131a28')
  rect(301,36,254,3,blue)
  label('◆',325,69,selected.color)
  label(selected.file,357,69,white,21)
  label('‹    ›',1040,69,muted,23)
  label(selected.folder+'  ›  '+selected.name,333,119,muted,17)
  selected.code.split('\n').forEach((line,i)=>{
    const y=157+i*27
    label(String(i+1).padStart(2),326,y,'#6d809f',17)
    let x=380
    for(const {text,color} of tokenize(line)){
      label(text,x,y,color,21)
      x+=c.measureText(text).width
    }
  })
  rect(301,493,w-301,1,'#354054')
  const columns=[['EXPERIÊNCIAS',selected.jobs.map(job=>job.company)],['PROJETOS',selected.repos.map(repo=>repo.title)]]
    .filter(([,values])=>values.length)
  if(!columns.length)columns.push(['NA MESMA PASTA',folders.find(group=>group.name===selected.folder).files.filter(f=>f!==selected).map(f=>f.file)])
  columns.forEach(([title,values],i)=>{
    const x=333+390*i
    label(title,x,521,muted,15)
    values.forEach((value,j)=>label(value,x,545+j*22,i?blue:white,16))
  })
  rect(0,h-29,w,29,'#155586')
  label('⑂  quarto',21,h-9,white,17)
  label('UTF-8     '+selected.name,w-295,h-9,white,16)
}
