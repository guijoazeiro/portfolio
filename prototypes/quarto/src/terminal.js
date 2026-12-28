import pt from '../../../messages/pt.json' with {type:'json'}
import {experiences,period,projects} from './portfolioContent.js'

// The extra command belongs to the room, not the live portfolio.
export const labels={
  ...pt.Terminal,
  helpPortuguese:pt.Terminal.helpPortuguese.replace('\nprojetos','\nexperiencias\nprojetos'),
  helpEnglish:pt.Terminal.helpEnglish.replace('\nprojects','\nexperience\nprojects')
}
const command=text=>({kind:'command',text})
const output=text=>({kind:'output',text})
const status={kind:'status',text:labels.statusMessage}

export const initialLines=[
  command(labels.initialAboutCommand),output(labels.aboutResponse),
  command(labels.statusCommand),status,{kind:'hint',text:labels.hint}
]
export const initialSession={lines:initialLines,history:[],index:-1,input:''}

// All commands are simulated, including ./status.sh.
function execute(lines,raw){
  const key=raw.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  let result,destination=null
  switch(key){
    case 'limpar':case 'clear':return {lines:initialLines,destination}
    case 'ajuda':result=[output(labels.helpPortuguese)];break
    case 'help':result=[output(labels.helpEnglish)];break
    case 'sobre':case 'about':result=[output(labels.aboutResponse)];break
    case './status.sh':result=[status];break
    case 'experiencias':case 'experience':case 'experiences':
      result=[output('Experiências profissionais'),...experiences.map(job=>output(job.company+' · '+period(job)))]
      destination='experience'
      break
    case 'projetos':case 'projects':
      result=[output(labels.projects),...projects.map(project=>output(project.title))]
      destination='projects'
      break
    case 'habilidades':case 'skills':
      result=[output(labels.skills),output(pt.Hero.stack)]
      destination='skills'
      break
    default:result=[{kind:'error',text:labels.invalidCommand}]
  }
  return {lines:[...lines,command(raw),...result].slice(-80),destination}
}

export function terminalReducer(session,action){
  const {history,index,lines,input}=session
  switch(action.type){
    case 'input':return {...session,input:action.value,index:-1}
    case 'previous':{
      if(!history.length)return session
      const next=index<0?history.length-1:Math.max(0,index-1)
      return {...session,index:next,input:history[next]}
    }
    case 'next':{
      if(index<0)return session
      const next=index+1<history.length?index+1:-1
      return {...session,index:next,input:history[next]??''}
    }
    case 'submit':{
      const raw=input.trim()
      if(!raw)return session
      return {...execute(lines,raw),history:[...history,raw].slice(-24),index:-1,input:''}
    }
    case 'navigated':return {...session,destination:null}
    default:return session
  }
}
