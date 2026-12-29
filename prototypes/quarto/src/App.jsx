import React, {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {mountViewer} from './viewer'
import {albums} from './pressings.js'
import {initialSound,localTrack,recordPlayer} from './recordPlayer.js'
import {openStream} from './stream.js'
import {RecordSound} from './RecordSound.jsx'
import {Portfolio} from './Portfolio.jsx'
import {initialTab,tabs} from './portfolioContent.js'
import {Skills} from './Skills.jsx'
import {Terminal} from './Terminal.jsx'

import { TbArrowLeft, TbChevronLeft, TbChevronRight, TbVinyl, TbPlayerStopFilled, TbArrowUpRight, TbRotate360, TbRotate, TbMinus, TbPlus, TbSun, TbMoon, TbBriefcase, TbTerminal2, TbCode, TbBallFootball } from 'react-icons/tb'

const params=new URLSearchParams(window.location.search)
const focus=params.get('foco')
const preview=albums.find(album=>album.id===params.get('album'))??albums[0]
const previewIndex=albums.indexOf(preview)
const detail=['teclado','fone','garrafa','discos','vitrola','pele','piso','paredes','janela','fecho'].includes(focus)?focus:null
const description={
  janela:'Janela de alumínio preto em nove painéis, com vista para a cidade e as montanhas.',
  fecho:'Detalhe do puxador, das vedações e do trilho da folha central da janela.',
  paredes:'Parede grafite sob a janela, com rodapé acetinado e friso junto ao piso de tacos.',
  piso:'Piso de madeira com blocos de quatro tacos em direções alternadas, aos pés da cama.',
  pele:'Quadro de madeira com foto em preto e branco do Pelé comemorando com a camisa do Santos. Na legenda, Santos F.C. e Vila Belmiro.',
  discos:'Estante de vinis com toca-discos e capas de Sobrevivendo no Inferno, Reasonable Doubt e Pray for Paris.',
  vitrola:'Toca-discos com o álbum '+preview.title+' de '+preview.artist+' e braço em S que leva a agulha até o primeiro sulco.',
  teclado:'Teclado mecânico com luz branca e mouse preto sem fio.',
  garrafa:'Garrafa de água cinza fosca com tampa preta à esquerda dos monitores.',
  fone:'Headphone preto com almofadas de couro pendurado sob a mesa.'
}[detail]||'Quarto em 3D. Cama, quadro do Pelé, janela, mesa com três monitores, estante com vinis e toca-discos.'

export function App(){
  const canvas=useRef(null)
  const ballButton=useRef(null)
  const [hits,setHits]=useState({bottle:false,albums:0,portrait:false})
  const resetLabel=hits.albums||hits.portrait?'Repor tudo':hits.bottle?'Repor bola e garrafa':'Repor bola'
  const ballHint=!hits.portrait?'Mire no quadro ou no vaso':hits.albums<albums.length?'Arraste até uma capa':hits.bottle?'Mire no vaso':'Arraste até a garrafa'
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
  const [area,setArea]=useState(null)
  const atDesk=area==='desk'
  const atRecords=area==='records'
  const [albumIndex,setAlbumIndex]=useState(detail==='vitrola'?previewIndex:null)
  const album=detail==='vitrola'?preview:albums[albumIndex]
  const player=useRef(null)
  const [sound,setSound]=useState(initialSound)
  const [tab,setTab]=useState(initialTab)
  const [{monitor,texture},setView]=useState({monitor:null})
  const overlay=useRef(null)
  useEffect(()=>{
    function changeMonitor(name,previousTexture,nextTexture){
      if(previousTexture)overlay.current?.snapshot(previousTexture)
      setView({monitor:name,texture:nextTexture})
    }
    const audio=recordPlayer(setSound,{
      library:import.meta.env.DEV?localTrack:undefined,
      stream:import.meta.env.PROD&&import.meta.env.VITE_QUARTO_STREAMING==='1'?openStream:undefined
    })
    player.current=audio
    viewer.current=mountViewer(canvas.current,day,{
      detail,previewIndex,ballButton:ballButton.current,onHits:setHits,onReady:()=>setStatus('ready'),onError:()=>setStatus('error'),
      onAreaChange:setArea,onMonitorChange:changeMonitor,onContact:audio.contact,
      onAlbumChange:index=>{
        setAlbumIndex(index)
        if(index===null)audio.stop()
        else audio.select(albums[index])
      }
    })
    return ()=>{
      viewer.current.dispose()
      audio.dispose()
    }
  },[])
  useLayoutEffect(()=>{
    // Render the requested tab on the actual angled LCD before the camera arrives.
    if(monitor==='portfolio')overlay.current.snapshot(texture)
  },[monitor,texture])
  function stopAlbum(){
    viewer.current.stopAlbum()
    if(!monitor)canvas.current.focus({preventScroll:true})
  }
  function navigateFromTerminal(destination){
    const requestedTab=tabs.find(file=>file.id===destination)
    if(requestedTab){
      setTab(requestedTab)
      viewer.current.visitMonitor('portfolio')
    }else if(destination==='skills'){
      viewer.current.visitMonitor('skills')
    }
  }
  const instructions=atRecords
    ? 'Estante de discos. Use as setas para a esquerda e para a direita para escolher o vinil. A música começa quando a agulha encosta no disco. Esc volta ao quarto.'
    : atDesk
      ? 'Vista da mesa com três monitores. Pressione S para explorar a stack, P para abrir o portfólio, Enter para abrir o terminal ou Esc para voltar ao quarto.'
      : description+(detail?'':' Pressione Enter para explorar o setup, V para explorar os discos, B para chutar, Shift+B para mirar na garrafa, 1 a 3 nos discos, 4 no quadro do Pelé, 5 no vaso pendurado ou R para repor tudo.')
  return <main data-focus={atDesk?'mesa':atRecords?'discos':detail} className={day?'day':'night'} aria-label="Quarto do Guilherme em 3D">
    <canvas ref={canvas} tabIndex={monitor?-1:0} aria-hidden={!!monitor} aria-label={atRecords?instructions:instructions+' Gire com as setas, use mais e menos para o zoom e zero para restaurar a vista.'} />
    {!detail&&<button ref={ballButton} className="kick" hidden={status!=='ready'||!!area}
      aria-label="Chutar bola" aria-keyshortcuts="B Shift+B 1 2 3 4 5" aria-description="Toque para chutar baixo. Arraste mais longe para chutar alto. Mire na garrafa, nas capas dos discos, no quadro do Pelé ou no vaso pendurado.">
      <span aria-hidden="true"><TbBallFootball/>{ballHint}</span>
      <i aria-hidden="true"/>
      <svg className="flight" aria-hidden="true"><path/><circle/>{albums.map(album=><circle key={album.id}/>)}<circle/><circle/></svg>
    </button>}
    {status==='loading'&&<p role="status">Preparando o quarto…</p>}
    {status==='error'&&<div className="fallback">
      <div className="albums">
        {albums.map(({title,file})=><img key={file} src={'./'+file} alt={title}/>)}
      </div>
      <p role="alert">Não foi possível abrir o quarto em 3D. Estes são os três álbuns da estante.</p>
    </div>}
    {status==='ready'&&<>
      {!detail&&(area?
        <button className="back" onClick={()=>monitor?viewer.current.visitMonitor(null):viewer.current.visit(null)} aria-keyshortcuts="Escape">
          <TbArrowLeft aria-hidden="true"/>{monitor?'Voltar à mesa':'Voltar ao quarto'}<kbd aria-hidden="true">Esc</kbd>
        </button>:
        <>
          <button className="explore desk" onClick={()=>viewer.current.visit('desk')} aria-label="Explorar setup" aria-keyshortcuts="Enter">
            <span>Explorar setup<TbArrowUpRight aria-hidden="true"/></span>
          </button>
          <button className="explore records" onClick={()=>viewer.current.visit('records')} aria-label="Explorar discos" aria-keyshortcuts="V">
            <span>Explorar discos<TbArrowUpRight aria-hidden="true"/></span>
          </button>
        </>)}
      <div className="room-tools">
        {album&&<RecordSound album={album} player={player.current} sound={sound} onStop={stopAlbum}
          onActivate={()=>albumIndex===null?viewer.current.restartPreview():player.current.select(album)}/>}
        <div className="time" role="group" aria-label="Iluminação do quarto">
          <button aria-pressed={day} aria-label="Dia" onClick={()=>changeLight(true)}><TbSun aria-hidden="true"/><span>Dia</span></button>
          <button aria-pressed={!day} aria-label="Noite" onClick={()=>changeLight(false)}><TbMoon aria-hidden="true"/><span>Noite</span></button>
        </div>
      </div>
      {!detail&&<>
        <Skills ref={monitor==='skills'?overlay:null} active={monitor==='skills'}/>
        <Portfolio ref={monitor==='portfolio'?overlay:null} active={monitor==='portfolio'} tab={tab} setTab={setTab}/>
        <Terminal ref={monitor==='terminal'?overlay:null} active={monitor==='terminal'} onNavigate={navigateFromTerminal}/>
      </>}
      {atRecords&&<div className="record-picker" role="group" aria-label="Álbuns da estante">
        <button aria-label="Álbum anterior" aria-keyshortcuts="ArrowLeft" onClick={()=>viewer.current.stepAlbum(-1)}><TbChevronLeft aria-hidden="true"/></button>
        <div role="status" aria-live="polite" aria-atomic="true">
          {album?<><strong>{album.title}</strong><small>{album.artist}</small></>:
            <span><TbVinyl aria-hidden="true"/>Escolha um álbum</span>}
        </div>
        {album&&<button className="stop-record" aria-label="Parar e guardar o disco" title="Parar e guardar o disco" onClick={stopAlbum}>
          <TbPlayerStopFilled aria-hidden="true"/>
        </button>}
        <button aria-label="Próximo álbum" aria-keyshortcuts="ArrowRight" onClick={()=>viewer.current.stepAlbum(1)}><TbChevronRight aria-hidden="true"/></button>
      </div>}
      {!monitor&&!atRecords&&<>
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
          {!detail&&!atDesk&&<button className="reset-ball" aria-label={resetLabel} aria-keyshortcuts="R" title={resetLabel+' (R)'} onClick={()=>viewer.current.resetBall()}>
            <TbBallFootball aria-hidden="true"/><span>{resetLabel}</span>
          </button>}
          <button aria-label="Afastar" title="Afastar (−)" onClick={()=>viewer.current.zoom(1/1.22)}><TbMinus aria-hidden="true" strokeWidth={1.65}/></button>
          <button aria-label="Aproximar" title="Aproximar (+)" onClick={()=>viewer.current.zoom(1.22)}><TbPlus aria-hidden="true" strokeWidth={1.65}/></button>
          <button aria-label="Restaurar vista" title="Restaurar vista (0)" onClick={()=>viewer.current.reset()}><TbRotate aria-hidden="true" strokeWidth={1.65}/></button>
        </div>
      </>}
    </>}
  </main>
}
