import React, {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {mountViewer} from './viewer'
import {Portfolio} from './Portfolio.jsx'
import {initialTab,tabs} from './portfolioContent.js'
import {Skills} from './Skills.jsx'
import {Terminal} from './Terminal.jsx'

import { TbArrowLeft, TbArrowUpRight, TbRotate360, TbRotate, TbMinus, TbPlus, TbSun, TbMoon, TbBriefcase, TbTerminal2, TbCode } from 'react-icons/tb'

const focus=new URLSearchParams(window.location.search).get('foco')
const detail=['teclado','fone','garrafa','discos','vitrola','pele','piso','paredes','janela','fecho'].includes(focus)?focus:null
const description={
  janela:'Janela de alumínio preto em nove painéis, com vista para a cidade e as montanhas.',
  fecho:'Detalhe do puxador, das vedações e do trilho da folha central da janela.',
  paredes:'Parede grafite sob a janela, com rodapé acetinado e friso junto ao piso de tacos.',
  piso:'Piso de madeira com blocos de quatro tacos em direções alternadas, aos pés da cama.',
  pele:'Quadro de madeira com foto em preto e branco do Pelé comemorando com a camisa do Santos. Na legenda, Santos F.C. e Vila Belmiro.',
  discos:'Estante de vinis com toca-discos e capas de Sobrevivendo no Inferno, Reasonable Doubt e Pray for Paris.',
  vitrola:'Toca-discos com um vinil dos Racionais e braço em S sobre o disco.',
  teclado:'Teclado mecânico com luz branca e mouse preto sem fio.',
  garrafa:'Garrafa de água cinza fosca com tampa preta à esquerda dos monitores.',
  fone:'Headphone preto com almofadas de couro pendurado sob a mesa.'
}[detail]||'Quarto em 3D. Cama, quadro do Pelé, janela, mesa com três monitores, estante com vinis e toca-discos.'

export function App(){
  const canvas=useRef(null)
  const viewer=useRef(null)
  const [day,setDay]=useState(()=>{
    try { return localStorage.getItem('quarto.turno')==='dia' }
    catch { return false }
  })
  function changeLight(isDay){
    setDay(isDay)
    viewer.current.setDay(isDay)
    try { localStorage.setItem('quarto.turno',isDay?'dia':'noite') }
    catch { /* The switch also works when storage is unavailable. */ }
  }
  const [status,setStatus]=useState('loading')
  const [atDesk,setAtDesk]=useState(false)
  const [tab,setTab]=useState(initialTab)
  const [{monitor,texture},setView]=useState({monitor:null})
  const overlay=useRef(null)
  useEffect(()=>{
    function changeMonitor(name,previousTexture,nextTexture){
      if(previousTexture)overlay.current?.snapshot(previousTexture)
      setView({monitor:name,texture:nextTexture})
    }
    viewer.current=mountViewer(canvas.current,day,()=>setStatus('ready'),()=>setStatus('error'),detail,setAtDesk,changeMonitor)
    return ()=>viewer.current.dispose()
  },[])
  useLayoutEffect(()=>{
    // Render the requested tab on the actual angled LCD before the camera arrives.
    if(monitor==='portfolio')overlay.current.snapshot(texture)
  },[monitor,texture])
  function navigateFromTerminal(destination){
    const requestedTab=tabs.find(file=>file.id===destination)
    if(requestedTab){
      setTab(requestedTab)
      viewer.current.visitMonitor('portfolio')
    }else if(destination==='skills'){
      viewer.current.visitMonitor('skills')
    }
  }
  const instructions=atDesk?'Vista da mesa com três monitores. Pressione S para explorar a stack, P para abrir o portfólio, Enter para abrir o terminal ou Esc para voltar ao quarto.':
    description+(detail?'':' Pressione Enter para explorar o setup.')
  return <main data-focus={atDesk?'mesa':detail} className={day?'day':'night'} aria-label="Quarto do Guilherme em 3D">
    <canvas ref={canvas} tabIndex={monitor?-1:0} aria-hidden={!!monitor} aria-label={instructions+' Gire com as setas, use mais e menos para o zoom e zero para restaurar a vista.'} />
    {status==='loading'&&<p role="status">Preparando o quarto…</p>}
    {status==='error'&&<div className="fallback">
      <div className="albums">
        <img src="./sobrevivendo-no-inferno.jpg" alt="Sobrevivendo no Inferno"/>
        <img src="./reasonable-doubt.jpg" alt="Reasonable Doubt"/>
        <img src="./pray-for-paris.jpg" alt="Pray for Paris"/>
      </div>
      <p role="alert">Não foi possível abrir o quarto em 3D. Estes são os três álbuns da estante.</p>
    </div>}
    {status==='ready'&&<>
      {!detail&&(atDesk?
        <button className="back" onClick={()=>monitor?viewer.current.visitMonitor(null):viewer.current.visitDesk(false)} aria-keyshortcuts="Escape">
          <TbArrowLeft aria-hidden="true"/>{monitor?'Voltar à mesa':'Voltar ao quarto'}<kbd aria-hidden="true">Esc</kbd>
        </button>:
        <button className="explore" onClick={()=>viewer.current.visitDesk(true)} aria-label="Explorar setup">
          <span>Explorar setup<TbArrowUpRight aria-hidden="true"/></span>
        </button>)}
      <div className="time" role="group" aria-label="Iluminação do quarto">
        <button aria-pressed={day} onClick={()=>changeLight(true)}><TbSun aria-hidden="true"/>Dia</button>
        <button aria-pressed={!day} onClick={()=>changeLight(false)}><TbMoon aria-hidden="true"/>Noite</button>
      </div>
      {!detail&&<>
        <Skills ref={monitor==='skills'?overlay:null} active={monitor==='skills'}/>
        <Portfolio ref={monitor==='portfolio'?overlay:null} active={monitor==='portfolio'} tab={tab} setTab={setTab}/>
        <Terminal ref={monitor==='terminal'?overlay:null} active={monitor==='terminal'} onNavigate={navigateFromTerminal}/>
      </>}
      {!monitor&&<>
        {atDesk&&<div className="monitor-links" role="group" aria-label="Monitores">
          <button className="open-skills" onClick={()=>viewer.current.visitMonitor('skills')} aria-label="Abrir stack de habilidades no monitor esquerdo" aria-keyshortcuts="S">
            <TbCode aria-hidden="true"/>Stack<kbd aria-hidden="true">S</kbd>
          </button>
          <button className="open-portfolio" onClick={()=>viewer.current.visitMonitor('portfolio')} aria-label="Abrir portfólio no monitor central" aria-keyshortcuts="P">
            <TbBriefcase aria-hidden="true"/>Portfólio<kbd aria-hidden="true">P</kbd>
          </button>
          <button className="open-terminal" onClick={()=>viewer.current.visitMonitor('terminal')} aria-label="Abrir terminal no monitor direito" aria-keyshortcuts="Enter">
            <TbTerminal2 aria-hidden="true"/>Terminal<kbd aria-hidden="true">Enter</kbd>
          </button>
        </div>}
        <div className="hint"><TbRotate360 aria-hidden="true" strokeWidth={1.65}/>{atDesk?'Arraste para olhar':'Arraste para girar'}</div>
        <div role="group" aria-label="Câmera" className="controls">
          <button aria-label="Afastar" title="Afastar (−)" onClick={()=>viewer.current.zoom(1/1.22)}><TbMinus aria-hidden="true" strokeWidth={1.65}/></button>
          <button aria-label="Aproximar" title="Aproximar (+)" onClick={()=>viewer.current.zoom(1.22)}><TbPlus aria-hidden="true" strokeWidth={1.65}/></button>
          <button aria-label="Restaurar vista" title="Restaurar vista (0)" onClick={()=>viewer.current.reset()}><TbRotate aria-hidden="true" strokeWidth={1.65}/></button>
        </div>
      </>}
    </>}
  </main>
}
