import {test} from 'node:test'
import assert from 'node:assert/strict'
import pt from '../../../messages/pt.json' with {type:'json'}
import {initialSession,labels,terminalReducer} from '../src/terminal.js'
import {tabs} from '../src/portfolioContent.js'

const submit=(value,session=initialSession)=>terminalReducer({...session,input:value},{type:'submit'})
const recall=(session,type)=>terminalReducer(session,{type})

test('initial output and the two help lists match the portfolio',()=>{
  assert.deepEqual(initialSession.lines.map(line=>line.text),[
    'sobre',labels.aboutResponse,'./status.sh',labels.statusMessage,labels.hint
  ])
  assert.equal(submit('  AJÚDA ').lines.at(-1).text,labels.helpPortuguese)
  assert.equal(submit('help').lines.at(-1).text,labels.helpEnglish)
})

test('Portuguese commands and their English aliases show portfolio content',()=>{
  for(const [commands,expected] of [
    [['sobre','about'],[labels.aboutResponse]],
    [['./status.sh'],[labels.statusMessage]],
    [['projetos','projects'],[labels.projects,...['First','Second','Third','Fourth'].map(k=>pt.Projects[k].title)]],
    [['habilidades','skills'],[labels.skills,pt.Hero.stack]]
  ]){
    for(const command of commands){
      const response=submit(command).lines.slice(initialSession.lines.length+1)
      assert.deepEqual(response.map(line=>line.text),expected)
    }
  }
})

test('the room advertises experience in both languages and lists the public work history',()=>{
  assert.ok(submit('ajuda').lines.at(-1).text.split('\n').includes('experiencias'))
  assert.ok(submit('help').lines.at(-1).text.split('\n').includes('experience'))
  const previous=recall(submit('projetos'),'navigated')
  const session=submit('experiencias',previous)
  assert.equal(tabs.find(tab=>tab.id===session.destination)?.file,'experiencias.md')
  assert.deepEqual(session.history,['projetos','experiencias'])
  const jobs=[pt.Experience.First,pt.Experience.Second,pt.Experience.Third]
  assert.deepEqual(session.lines.slice(-jobs.length).map(line=>line.text),
    jobs.map(job=>job.company+' · '+job.startDate+' — '+job.endDate))
})

test('navigation commands request a monitor once per submission',()=>{
  for(const [command,destination] of [
    ['experiencias','experience'],[' EXPERIÊNCIAS ','experience'],
    ['experience','experience'],['experiences','experience'],
    [' Projetos ','projects'],['PROJECTS','projects'],
    ['habilidades','skills'],[' Skills ','skills']
  ]){
    const input=terminalReducer(initialSession,{type:'input',value:command})
    assert.ok(!input.destination)
    const submitted=terminalReducer(input,{type:'submit'})
    assert.equal(submitted.destination,destination)
    assert.equal(submitted.input,'')
    const returned=terminalReducer(submitted,{type:'navigated'})
    assert.equal(returned.lines,submitted.lines)
    assert.equal(returned.destination,null)
    const recalled=recall(returned,'previous')
    assert.equal(recalled.input,command.trim())
    assert.equal(recalled.destination,null)
    assert.equal(terminalReducer(recalled,{type:'submit'}).destination,destination)
  }
  for(const command of ['ajuda','help','sobre','about','./status.sh','experiencias extra','skills extra','projects.sh','limpar','clear']){
    assert.equal(submit(command).destination,null)
  }
})

test('the simulated terminal ignores blank input and rejects extra commands or arguments',()=>{
  assert.equal(submit('   ').lines,initialSession.lines)
  assert.equal(submit('   ').history.length,0)
  for(const input of ['status','npm run dev','help about','__proto__','constructor','./status.sh && ls']){
    assert.deepEqual(submit(input).lines.at(-1),{kind:'error',text:labels.invalidCommand})
  }
})

test('clear resets the screen but keeps command recall and bounds the session',()=>{
  let session=initialSession
  for(let i=0;i<100;i++)session=submit('cmd '+i,session)
  assert.equal(session.lines.length,80)
  assert.equal(session.history.length,24)
  for(const command of ['limpar','clear']){
    const clean=submit(command,session)
    assert.deepEqual(clean.lines,initialSession.lines)
    const prev=recall(clean,'previous')
    assert.equal(prev.input,command)
    assert.equal(recall(prev,'previous').input,'cmd 99')
    assert.equal(recall(prev,'next').input,'')
  }
})
