import React,{useImperativeHandle,useLayoutEffect,useRef,useState} from 'react'
import {TbArrowUpRight,TbChevronRight,TbGitBranch,TbBrandGithub} from 'react-icons/tb'
import {VscMarkdown,VscRepo} from 'react-icons/vsc'
import greens from '../../../public/experience/greens-corp-wordmark-transparent.webp?inline'
import ttms from '../../../public/experience/ttms-technologies-wordmark.webp?inline'
import adin from '../../../public/experience/adin-marketing-digital-wordmark.webp?inline'
import {experiences,projects,period,projectLinkLabel,tabs,initialJob} from './portfolioContent.js'
import {drawPortfolio} from './portfolioScreen.js'
import './portfolio.css'

const logos=[greens,ttms,adin]

function ExperienceList({expanded,onToggle}){
  return experiences.map((job,i)=>{
    const open=expanded===job.id
    return <article key={job.id} className="job">
      <h3>
        <button type="button" aria-expanded={open} id={'company-'+job.id} aria-controls={'job-'+job.id}
          onClick={event=>onToggle(open?null:job.id,event.currentTarget)}>
          <TbChevronRight className="fold" aria-hidden="true"/>
          <img src={logos[i]} alt=""/>
          <span className="position"><strong>{job.company}</strong><span>{job.role}</span></span>
          <span className="period">{period(job)}</span>
        </button>
      </h3>
      <ul id={'job-'+job.id} hidden={!open} aria-labelledby={'company-'+job.id}>
        {job.bullets.map(item=><li key={item}>{item}</li>)}
      </ul>
    </article>
  })
}

function ProjectList(){
  return projects.map(project=>
    <a key={project.id} className="repo" href={project.githubLink} target="_blank" rel="noopener noreferrer"
      aria-label={projectLinkLabel(project)}>
      <VscRepo aria-hidden="true"/>
      <div>
        <h3>{project.title}</h3>
        <div className="summary">{project.description}</div>
        <ul aria-label="Tecnologias">{project.technologies.map(tech=><li key={tech}>{tech}</li>)}</ul>
      </div>
      <span className="source"><TbBrandGithub aria-hidden="true"/><span>GitHub</span><TbArrowUpRight aria-hidden="true"/></span>
    </a>)
}

export function Portfolio({active,ref,tab,setTab}){
  const [expanded,setExpanded]=useState(initialJob)
  const tabButtons=useRef({})
  const page=useRef(null)
  const offsets=useRef({})
  const reveal=useRef(null)

  useImperativeHandle(ref,()=>({
    snapshot(texture){
      drawPortfolio(texture.image,tab,expanded)
      texture.needsUpdate=true
    }
  }),[tab,expanded])

  useLayoutEffect(()=>{
    if(!active)return
    tabButtons.current[tab.id].focus({preventScroll:true})
    page.current.scrollTop=offsets.current[tab.id]??0
  },[active,tab])

  useLayoutEffect(()=>{
    if(!reveal.current)return
    const article=reveal.current.closest('article')
    const panel=page.current.getBoundingClientRect()
    const row=article.getBoundingClientRect()
    if(row.top<panel.top||row.bottom>panel.bottom)article.scrollIntoView({block:'start'})
    reveal.current=null
  },[expanded])

  if(!active)return null

  function navigate(event){
    const index=tabs.indexOf(tab)
    let next
    switch(event.key){
      case 'Home':next=0;break
      case 'End':next=tabs.length-1;break
      case 'ArrowRight':next=(index+1)%tabs.length;break
      case 'ArrowLeft':next=(index-1+tabs.length)%tabs.length;break
      default:return
    }
    event.preventDefault()
    setTab(tabs[next])
  }

  return <section className="editor" aria-label="Portfólio no monitor central">
    <header aria-hidden="true">
      <div className="traffic"><i/><i/><i/></div>
      {tab.file} — guilherme
    </header>
    <div className="files" role="tablist" aria-label="Arquivos do portfólio" onKeyDown={navigate}>
      {tabs.map(file=><button type="button" role="tab" key={file.id}
        id={'tab-'+file.id} aria-label={file.name} aria-selected={file===tab}
        aria-controls={'page-'+file.id} tabIndex={file===tab?0:-1}
        ref={node=>{tabButtons.current[file.id]=node}} onClick={()=>setTab(file)}>
        <VscMarkdown aria-hidden="true"/>{file.file}
      </button>)}
    </div>
    {tabs.map(file=><div key={file.id} role="tabpanel" tabIndex={0} className="document"
      hidden={file!==tab} ref={file===tab?page:null} id={'page-'+file.id} aria-labelledby={'tab-'+file.id}
      onScroll={event=>{offsets.current[file.id]=event.currentTarget.scrollTop}}>
      <h2><span aria-hidden="true">#</span>{file.heading}</h2>
      {file.id==='experience'?<ExperienceList expanded={expanded} onToggle={(id,button)=>{
        reveal.current=button
        setExpanded(id)
      }}/>:<ProjectList/>}
    </div>)}
    <footer aria-hidden="true">
      <TbGitBranch/>quarto<span>UTF-8</span><VscMarkdown/>Markdown
    </footer>
  </section>
}
