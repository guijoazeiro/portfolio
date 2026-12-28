import React, {useEffect, useRef, useState} from 'react'
import {mountViewer} from './viewer'

import { TbRotate360, TbRotate, TbMinus, TbPlus, TbSun, TbMoon } from 'react-icons/tb'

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
  useEffect(()=>{
    viewer.current=mountViewer(canvas.current,day,()=>setStatus('ready'),()=>setStatus('error'),detail)
    return ()=>viewer.current.dispose()
  },[])
  return <main data-focus={detail} className={day?'day':'night'} aria-label="Quarto do Guilherme em 3D">
    <canvas ref={canvas} tabIndex={0} aria-label={description+' Gire com as setas, use mais e menos para o zoom e zero para voltar ao início.'} />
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
      <div className="time" role="group" aria-label="Iluminação do quarto">
        <button aria-pressed={day} onClick={()=>changeLight(true)}><TbSun aria-hidden="true"/>Dia</button>
        <button aria-pressed={!day} onClick={()=>changeLight(false)}><TbMoon aria-hidden="true"/>Noite</button>
      </div>
      <div className="hint"><TbRotate360 aria-hidden="true" strokeWidth={1.65}/>Arraste para girar</div>
      <div role="group" aria-label="Câmera" className="controls">
        <button aria-label="Afastar" title="Afastar (−)" onClick={()=>viewer.current.zoom(1/1.22)}><TbMinus aria-hidden="true" strokeWidth={1.65}/></button>
        <button aria-label="Aproximar" title="Aproximar (+)" onClick={()=>viewer.current.zoom(1.22)}><TbPlus aria-hidden="true" strokeWidth={1.65}/></button>
        <button aria-label="Restaurar vista" title="Restaurar vista (0)" onClick={()=>viewer.current.reset()}><TbRotate aria-hidden="true" strokeWidth={1.65}/></button>
      </div>
    </>}
  </main>
}
