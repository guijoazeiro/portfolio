import React,{useImperativeHandle,useLayoutEffect,useRef,useState} from 'react'
import {VscChevronRight,VscChevronLeft,VscClose,VscCollapseAll,VscExpandAll,VscFolder,
  VscFolderOpened,VscFiles,VscSearch,VscBriefcase,VscGithubAlt,VscLinkExternal} from 'react-icons/vsc'
import {TbAutomation,TbBrandAws,TbGitBranch,TbSql} from 'react-icons/tb'
import {SiDocker,SiExpress,SiFastify,SiGo,SiGithubactions,SiLinux,SiMongodb,SiNestjs,
  SiNextdotjs,SiNginx,SiNodedotjs,SiOpenai,SiOpenjdk,SiPostgresql,SiPython,SiReact,
  SiRedis,SiSpringboot,SiTailwindcss,SiTypescript} from 'react-icons/si'
import {files,folders,initialFile,matchFiles} from './skillsContent.js'
import {drawSkills,tokenize} from './skillsScreen.js'
import {projectLinkLabel} from './portfolioContent.js'
import './skills.css'

const icons={
  'Node.js':SiNodedotjs,Express:SiExpress,NestJS:SiNestjs,Fastify:SiFastify,'Spring Boot':SiSpringboot,
  TypeScript:SiTypescript,Python:SiPython,Go:SiGo,Java:SiOpenjdk,React:SiReact,'Next.js':SiNextdotjs,
  'Tailwind CSS':SiTailwindcss,PostgreSQL:SiPostgresql,Redis:SiRedis,MongoDB:SiMongodb,
  'SQL Server':TbSql,AWS:TbBrandAws,Docker:SiDocker,'GitHub Actions':SiGithubactions,
  Linux:SiLinux,NGINX:SiNginx,OpenAI:SiOpenai,n8n:TbAutomation
}

function Logo({item}){
  const Icon=icons[item.name]
  return <Icon aria-hidden="true" style={{color:item.color}}/>
}

function References({item,open}){
  const {jobs,repos}=item
  const siblings=folders.find(folder=>folder.name===item.folder).files
  return <div className="references">
    {jobs.length>0&&<div>
      <h3><VscBriefcase aria-hidden="true"/>Experiências</h3>
      {jobs.map(job=><div key={job.id}>{job.company}</div>)}
    </div>}
    {repos.length>0&&<div>
      <h3><VscGithubAlt aria-hidden="true"/>Projetos</h3>
      {repos.map(project=><a key={project.id} aria-label={projectLinkLabel(project)}
        href={project.githubLink} target="_blank" rel="noopener noreferrer">
        {project.title} <VscLinkExternal aria-hidden="true"/>
      </a>)}
    </div>}
    {!jobs.length&&!repos.length&&<div>
      <h3><VscFolderOpened aria-hidden="true"/>Na mesma pasta</h3>
      <div className="related">{siblings.filter(file=>file!==item).map(file=>
        <button key={file.name} onClick={()=>open(file)}><Logo item={file}/>{file.file}</button>)}</div>
    </div>}
  </div>
}

export function Skills({active,ref}){
  const [selected,setSelected]=useState(initialFile)
  const [expanded,setExpanded]=useState([initialFile.folder])
  const [query,setQuery]=useState(null)
  const [browsing,setBrowsing]=useState(false)
  const list=useRef(null)
  const search=useRef(null)
  const menu=useRef(null)
  const searching=query!==null

  useImperativeHandle(ref,()=>({
    snapshot(texture){
      drawSkills(texture.image,selected,expanded)
      texture.needsUpdate=true
    }
  }),[selected,expanded])

  useLayoutEffect(()=>{
    if(!active)return
    function focusSelection(){
      const current=list.current.querySelector('[aria-current="true"]')||list.current.querySelector('button')
      const target=menu.current.offsetWidth?menu.current:search.current||current
      target?.focus({preventScroll:true})
      target?.scrollIntoView({block:'nearest'})
    }
    focusSelection()
    // A rotation can hide the focused control when the sidebar becomes a menu.
    const observer=new ResizeObserver(()=>{
      const focused=document.activeElement
      if(focused===document.body||!focused.getClientRects().length)focusSelection()
    })
    observer.observe(list.current.closest('.workspace'))
    return ()=>observer.disconnect()
  },[active,selected,browsing,searching])

  if(!active)return null
  const index=files.indexOf(selected)
  const results=searching?matchFiles(query):[]
  function open(item){
    setSelected(item)
    setExpanded(groups=>groups.includes(item.folder)?groups:[...groups,item.folder])
    setQuery(null)
    setBrowsing(false)
  }
  function toggle(folder){
    setExpanded(groups=>groups.includes(folder)?groups.filter(name=>name!==folder):[...groups,folder])
  }
  function navigate(event){
    const rows=Array.from(list.current.querySelectorAll('button'))
    const row=event.target.closest('button')
    const i=rows.indexOf(row)
    if(i<0)return
    switch(event.key){
      case 'Home':rows[0].focus();break
      case 'End':rows.at(-1).focus();break
      case 'ArrowUp':rows[i-1]?.focus();break
      case 'ArrowDown':rows[i+1]?.focus();break
      case 'ArrowRight':
        if(row.getAttribute('aria-expanded')==='false')row.click()
        else if(row.hasAttribute('aria-expanded'))rows[i+1]?.focus()
        break
      case 'ArrowLeft':
        if(row.getAttribute('aria-expanded')==='true')row.click()
        else row.closest('.folder-group')?.querySelector('button').focus()
        break
      default:return
    }
    event.preventDefault()
  }
  function fileButton(item){
    return <button key={item.name} className="file-entry" aria-current={item===selected}
      title={item.name} aria-label={item.name+' · '+item.file} onClick={()=>open(item)}>
      <Logo item={item}/>{searching?item.name:item.file}
    </button>
  }
  return <section className="editor skills" aria-label="Habilidades no monitor esquerdo" data-browse={browsing}>
    <header aria-hidden="true">
      <div className="traffic"><i/><i/><i/></div>{selected.file} — habilidades
    </header>
    <div className="workspace">
      <nav className="explorer" aria-label="Explorador de habilidades">
        <div className="explorer-tools">
          {searching?<input ref={search} aria-label="Buscar tecnologia ou arquivo" placeholder="Buscar na stack"
            autoComplete="off" autoCapitalize="none" spellCheck={false} value={query}
            onChange={event=>setQuery(event.target.value)} onKeyDown={event=>{
              if(event.key==='Enter'&&results.length)open(results[0])
              if(event.key==='ArrowDown')list.current.querySelector('button')?.focus()
            }}/>:
            <strong>Explorador</strong>}
          <button title={searching?'Fechar busca':'Buscar na stack'} aria-label={searching?'Fechar busca':'Buscar na stack'}
            onClick={()=>setQuery(searching?null:'')}>{searching?<VscClose/>:<VscSearch/>}</button>
          {!searching&&<button title={expanded.length?'Recolher pastas':'Expandir pastas'}
            aria-label={expanded.length?'Recolher pastas':'Expandir pastas'}
            onClick={()=>setExpanded(expanded.length?[]:folders.map(folder=>folder.name))}>
            {expanded.length?<VscCollapseAll/>:<VscExpandAll/>}
          </button>}
          <button className="return-file" onClick={()=>open(selected)}>Voltar ao arquivo</button>
        </div>
        <div className="file-list" ref={list} onKeyDown={navigate}>
          {searching?(results.length?results.map(fileButton):<div role="status">Nenhum arquivo encontrado.</div>):
            folders.map(group=>{
              const isOpen=expanded.includes(group.name)
              const Folder=isOpen?VscFolderOpened:VscFolder
              return <div className="folder-group" key={group.name}>
                <button className="folder-entry" aria-expanded={isOpen} onClick={()=>toggle(group.name)}>
                  <VscChevronRight className="fold" aria-hidden="true"/>
                  <Folder style={{color:group.color}} aria-hidden="true"/>{group.name}
                </button>
                {isOpen&&<div className="children">{group.files.map(fileButton)}</div>}
              </div>
            })}
        </div>
      </nav>
      <div className="skill-view">
        <div className="skill-toolbar">
          <button className="browse-files" ref={menu} onClick={()=>setBrowsing(true)}><VscFiles/>Arquivos</button>
          <span className="selected-file"><Logo item={selected}/>{selected.file}</span>
          <div className="file-stepper">
            <span>{index+1} / {files.length}</span>
            <button aria-label="Arquivo anterior" title="Arquivo anterior" onClick={()=>open(files[(index+files.length-1)%files.length])}><VscChevronLeft/></button>
            <button aria-label="Próximo arquivo" title="Próximo arquivo" onClick={()=>open(files[(index+1)%files.length])}><VscChevronRight/></button>
          </div>
        </div>
        <div className="skill-scroll" key={selected.name} tabIndex={0} role="region" aria-label={'Exemplo de '+selected.name}>
          <div className="skill-path" aria-live="polite">
            {selected.folder}<VscChevronRight aria-hidden="true"/>{selected.name}
          </div>
          <pre><code>{selected.code.split('\n').map((line,i)=>
            <span className="code-line" key={i}>
              <span className="line-number" aria-hidden="true">{i+1}</span>
              <span>{tokenize(line).map(({text,color},j)=><span style={{color}} key={j}>{text}</span>)}</span>
            </span>)}</code></pre>
          <References item={selected} open={open}/>
        </div>
      </div>
    </div>
    <footer aria-hidden="true"><TbGitBranch/>quarto<span>UTF-8</span>{selected.name}</footer>
  </section>
}
