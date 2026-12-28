import assert from 'node:assert/strict'
import {test} from 'node:test'
import pt from '../../../messages/pt.json' with {type:'json'}
import {experiences,projects,tabs,initialJob,initialTab,projectLinkLabel} from '../src/portfolioContent.js'
import {drawPortfolio} from '../src/portfolioScreen.js'

test('the default document opens the most recent entry and reuses the portfolio content',()=>{
  assert.equal(initialTab.id,'experience')
  assert.equal(initialJob,pt.Experience.First.id)
  assert.deepEqual(experiences,[pt.Experience.First,pt.Experience.Second,pt.Experience.Third])
  assert.deepEqual(projects,[pt.Projects.First,pt.Projects.Second,pt.Projects.Third,pt.Projects.Fourth])
  for(const project of projects){
    assert.ok(projectLinkLabel(project).includes(project.title))
    assert.equal(new URL(project.githubLink).origin,'https://github.com')
  }
})

test('the angled LCD reflects the selected file and company',()=>{
  const labels=[]
  const context={fillRect(){},fillText:text=>labels.push(text),arc(){},beginPath(){},fill(){}}
  const canvas={width:1152,height:648,getContext:()=>context}
  drawPortfolio(canvas)
  for(const job of experiences){
    assert.ok(labels.includes(job.company))
    assert.equal(labels.includes(job.bullets[0]),job.id===initialJob)
  }
  labels.length=0
  drawPortfolio(canvas,initialTab,experiences[1].id)
  assert.ok(labels.includes(experiences[1].bullets[0]))
  assert.ok(!labels.includes(experiences[0].bullets[0]))
  labels.length=0
  drawPortfolio(canvas,tabs[1])
  assert.ok(!labels.includes(experiences[1].company))
  for(const project of projects)assert.ok(labels.includes(project.title))
})
