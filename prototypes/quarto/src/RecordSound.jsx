import React,{useEffect,useRef,useState} from 'react'
import {TbFileMusic,TbRestore,TbVolume,TbVolumeOff,TbVinyl,TbAlertCircle,TbPlayerStopFilled} from 'react-icons/tb'

export function RecordSound({album,player,sound,onStop,onActivate}){
  const [open,setOpen]=useState(false)
  const container=useRef(null),button=useRef(null),picker=useRef(null)
  const lastLevel=useRef(45)
  const {state,file,song,volume,streaming}=sound
  const locked=state==='idle'||state==='locked'
  const audible=state==='playing'&&volume>0
  const pending=!file&&!song&&(state==='cueing'||state==='loading')
  const name=file||song||(pending?album.title:album.beat)
  const status=locked?'Ativar som':state==='error'?'Falha ao abrir áudio'
    :state==='cueing'?'Preparando o vinil':state==='loading'?'Carregando áudio'
    :audible?'Tocando':'Silenciado'
  const label=locked?status:'Som do vinil · '+status+' · '+name
  useEffect(()=>{
    if(!open)return
    function outside(e){
      if(!container.current.contains(e.target))setOpen(false)
    }
    function escape(e){
      if(e.key!=='Escape')return
      e.preventDefault()
      e.stopPropagation()
      setOpen(false)
      button.current.focus()
    }
    document.addEventListener('pointerdown',outside)
    document.addEventListener('focusin',outside)
    document.addEventListener('keydown',escape,true)
    return ()=>{
      document.removeEventListener('pointerdown',outside)
      document.removeEventListener('focusin',outside)
      document.removeEventListener('keydown',escape,true)
    }
  },[open])
  function changeLevel(level){
    if(level)lastLevel.current=level
    player.setVolume(level)
  }
  function choose(e){
    const selected=e.target.files[0]
    if(selected)player.select(album,selected)
    e.target.value=''
  }
  return <div className="record-sound" ref={container}>
    <button className="sound-toggle" ref={button} aria-label={label} title={label} aria-expanded={open}
      onClick={()=>{
        if(locked)onActivate()
        setOpen(!open)
      }}>
      {state==='error'?<TbAlertCircle/>:locked||!volume?<TbVolumeOff/>:<TbVolume/>}
      {locked&&<span>Ativar som</span>}
      {audible&&<span className="meter" aria-hidden="true"><i/><i/><i/><i/></span>}
    </button>
    {open&&<div className="sound-panel" role="group" aria-label="Áudio do toca-discos">
      <div className="current-sound" role="status">
        <TbVinyl aria-hidden="true"/>
        <div><strong title={name}>{name}</strong><small>{status}{!pending&&(streaming?' · Streaming':file||song?' · Arquivo local':' · Instrumental')}</small></div>
      </div>
      <div className="level">
        <button aria-label={volume?'Silenciar':'Restaurar som'} onClick={()=>changeLevel(volume?0:lastLevel.current)}>
          {volume?<TbVolume/>:<TbVolumeOff/>}
        </button>
        <input aria-label="Volume do vinil" type="range" min="0" max="100" value={volume}
          onChange={e=>changeLevel(Number(e.target.value))}
          onKeyDown={e=>e.stopPropagation()}/>
        <small>{volume}%</small>
      </div>
      <button className="track-choice" onClick={()=>{setOpen(false);onStop()}}>
        <TbPlayerStopFilled aria-hidden="true"/>Parar e guardar o disco
      </button>
      <input hidden ref={picker} type="file" accept="audio/*" onChange={choose}/>
      <button className="track-choice" onClick={()=>picker.current.click()}>
        <TbFileMusic aria-hidden="true"/>{file?'Trocar arquivo':'Escolher arquivo local'}
      </button>
      {(file||state==='error')&&<button className="track-choice" onClick={()=>player.select(album,null)}>
        <TbRestore aria-hidden="true"/>{file?'Voltar à faixa padrão':'Tentar novamente'}
      </button>}
    </div>}
  </div>
}
