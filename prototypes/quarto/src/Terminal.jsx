import React,{useImperativeHandle,useLayoutEffect,useReducer,useRef} from 'react'
import {initialSession,labels,terminalReducer} from './terminal.js'
import {banner,colors,drawTerminal,ink,swatches} from './terminalScreen.js'

function Banner(){
  return <div className="shell-banner" aria-hidden="true">
    <div className="initials">{banner.map((row,i)=><div key={i} style={{color:colors[i]}}>{row}</div>)}</div>
    <div className="profile">
      <strong>guilherme@quarto</strong>
      <div><span>Shell</span>zsh</div>
      <div><span>Stack</span>React + Three.js</div>
      <div className="swatches">{swatches.map(color=><i key={color} style={{background:color}}/>)}</div>
    </div>
  </div>
}

function Prompt(){
  return <span className="prompt" aria-hidden="true"><b>➜</b> quarto </span>
}

export function Terminal({active,ref,onNavigate}){
  const [session,dispatch]=useReducer(terminalReducer,initialSession)
  const log=useRef(null)
  const input=useRef(null)
  const focusInput=()=>input.current?.focus({preventScroll:true})

  useImperativeHandle(ref,()=>({
    snapshot(texture){
      drawTerminal(texture.image,session.lines,session.input)
      texture.needsUpdate=true
    }
  }),[session])

  useLayoutEffect(()=>{
    if(!active)return
    focusInput()
    // Some mobile keyboards shrink only the visual viewport. Keep both the
    // projected screen and its input above the keyboard in those browsers.
    const viewport=window.visualViewport
    if(!viewport)return
    const room=input.current.closest('main')
    function fit(){
      if(viewport.scale!==1)return
      room.style.height=viewport.height+'px'
      room.style.top=viewport.offsetTop+'px'
    }
    fit()
    viewport.addEventListener('resize',fit)
    viewport.addEventListener('scroll',fit)
    return ()=>{
      viewport.removeEventListener('resize',fit)
      viewport.removeEventListener('scroll',fit)
      room.style.removeProperty('height')
      room.style.removeProperty('top')
    }
  },[active])
  useLayoutEffect(()=>{
    if(active)log.current.scrollTop=log.current.scrollHeight
  },[active,session.lines])

  // The LCD snapshot must include the submitted command and its output.
  // Consume the request once, so reopening Zsh never repeats the trip.
  useLayoutEffect(()=>{
    if(!active||!session.destination)return
    dispatch({type:'navigated'})
    onNavigate(session.destination)
  },[active,session.destination,onNavigate])

  if(!active)return null
  function recall(event){
    if(event.nativeEvent.isComposing)return
    if(event.key==='ArrowUp'||event.key==='ArrowDown'){
      event.preventDefault()
      dispatch({type:event.key==='ArrowUp'?'previous':'next'})
    }
  }
  return <section className="terminal" aria-label="Terminal Zsh" onClick={()=>{
    if(window.getSelection()?.isCollapsed)focusInput()
  }}>
    <header>&gt;_ &nbsp; quarto — zsh</header>
    <div className="shell">
      <div className="scrollback" ref={log}>
        <Banner/>
        <div role="log" aria-label={labels.logLabel} aria-live="polite">
          {session.lines.map(({kind,text},i)=>
            <div key={i} style={{color:ink[kind]}}>
              {kind==='command'&&<Prompt/>}{text}
            </div>)}
        </div>
      </div>
      <form onSubmit={event=>{event.preventDefault();dispatch({type:'submit'})}}>
        <Prompt/>
        <input ref={input} aria-label={labels.inputLabel} autoComplete="off" autoCapitalize="none" autoCorrect="off"
          enterKeyHint="send" spellCheck={false} value={session.input} onKeyDown={recall}
          onChange={event=>dispatch({type:'input',value:event.target.value})}/>
        {!session.input&&<span className="cursor" aria-hidden="true"/>}
      </form>
    </div>
  </section>
}
