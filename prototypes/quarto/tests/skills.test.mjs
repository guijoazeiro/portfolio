import {test} from 'node:test'
import assert from 'node:assert/strict'
import {stackTechnologies} from '../../../constants/constants.ts'
import {files,folders,initialFile,matchFiles} from '../src/skillsContent.js'
import {drawSkills,tokenize} from '../src/skillsScreen.js'

test('each portfolio technology has exactly one readable file',()=>{
  assert.deepEqual(files.map(item=>item.name).sort(),[...stackTechnologies].sort())
  assert.equal(new Set(files.map(item=>item.file)).size,files.length)
  assert.equal(initialFile.name,'Node.js')
  for(const folder of folders){
    assert.ok(folder.files.length)
    for(const item of folder.files){
      assert.equal(item.folder,folder.name)
      assert.ok(item.code.trim())
      for(const line of item.code.split('\n')){
        assert.equal(tokenize(line).map(token=>token.text).join(''),line)
      }
    }
  }
})

test('the explorer finds technologies, file names and folders without case or accent constraints',()=>{
  assert.equal(matchFiles('  SPRING boot ')[0].name,'Spring Boot')
  assert.equal(matchFiles('MAIN.GO')[0].name,'Go')
  assert.deepEqual(matchFiles('automacao').map(file=>file.name),['OpenAI','n8n'])
  assert.deepEqual(matchFiles('php'),[])
})

test('references use explicit portfolio mentions and common aliases',()=>{
  const get=name=>files.find(item=>item.name===name)
  assert.equal(get('Node.js').jobs.length,3)
  assert.equal(get('Go').jobs.length,0)
  assert.ok(get('Go').repos.some(project=>project.title==='MiniPaaS'))
  assert.equal(get('PostgreSQL').repos.length,4)
  assert.equal(get('SQL Server').jobs.length,0)
  assert.equal(get('Fastify').repos.length,0)
  assert.equal(get('Linux').jobs.length,1)
})

test('the physical display mirrors the selected file and the open folders',()=>{
  const labels=[]
  const ctx={fillText:text=>labels.push(text),fillRect(){},beginPath(){},arc(){},fill(){},measureText:()=>({width:10})}
  const canvas={width:1152,height:648,getContext:()=>ctx}
  drawSkills(canvas)
  assert.ok(labels.includes('node.js — habilidades'))
  assert.ok(labels.includes('express.js'))
  assert.ok(!labels.includes('python.py'))
  labels.length=0
  drawSkills(canvas,matchFiles('python')[0],['linguagens'])
  assert.ok(labels.includes('python.py — habilidades'))
  assert.ok(labels.includes('main.go'))
  assert.ok(!labels.includes('express.js'))
})
