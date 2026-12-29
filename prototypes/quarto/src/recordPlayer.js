// Start loading from the user's gesture, but only open the audio path when
// the real stylus reaches this record. Either event can happen first.
export const initialSound={state:'idle',volume:45,file:null}

export async function localTrack(id,signal){
  if(!['localhost','127.0.0.1','[::1]'].includes(location.hostname))return
  const response=await fetch('/__quarto/music/'+id,{signal,mode:'same-origin'})
  if(response.status!==200||response.headers.get('Content-Type')!=='audio/mpeg')return
  const title=decodeURIComponent(response.headers.get('X-Quarto-Title'))
  return {title,bytes:await response.arrayBuffer()}
}

export function recordPlayer(onChange,{createContext=()=>new AudioContext(),library,stream}={}){
  const files=new Map()
  let context,output,track,voice,contact=null,disposed=false
  let volume=initialSound.volume

  function publish(){
    if(!track||disposed)return
    const state=track.failed||track.status==='error'?'error'
      :!track.stream&&context.state!=='running'?'locked'
      :contact!==track.album.id?'cueing'
      :track.stream?track.status
      :voice?'playing':'loading'
    onChange({state,volume,file:track.file?.name,song:track.song,streaming:!!track.stream})
  }
  function fadeOut(){
    if(!voice)return
    const {source,gain}=voice
    const now=context.currentTime
    gain.gain.setTargetAtTime(0,now,.004)
    source.stop(now+.024)
    voice=null
  }
  function sync(){
    if(disposed||!track)return
    if(voice&&voice.id!==contact)fadeOut()
    if(track.stream){
      if(contact===track.album.id)track.stream.play()
      else track.stream.pause()
      publish()
      return
    }
    if(!voice&&track.buffer&&contact===track.album.id&&context.state==='running'){
      const source=context.createBufferSource()
      source.buffer=track.buffer
      source.loop=true
      const gain=context.createGain()
      gain.gain.value=0
      gain.gain.setTargetAtTime(1,context.currentTime,.003)
      source.connect(gain).connect(output)
      source.onended=()=>{source.disconnect();gain.disconnect()}
      source.start()
      voice={source,gain,id:contact}
    }
    publish()
  }
  async function load({album,file,request:{signal}}){
    async function decode(bytes){
      signal.throwIfAborted()
      return context.decodeAudioData(bytes)
    }
    if(file)return {buffer:await decode(await file.arrayBuffer())}
    if(library){
      try{
        const song=await library(album.id,signal)
        if(song)return {song:song.title,buffer:await decode(song.bytes)}
      }catch{
        // Don't start a fallback request after the user switched records.
        signal.throwIfAborted()
      }
    }
    const response=await fetch('./batidas/'+album.beat.toLowerCase()+'.mp3',{signal})
    if(!response.ok)throw new Error('Áudio indisponível')
    return {buffer:await decode(await response.arrayBuffer())}
  }
  async function select(album,file=files.get(album.id)){
    if(disposed)return
    if(!file&&track?.album.id===album.id&&track.status==='locked'){
      track.stream.play()
      return
    }
    if(file)files.set(album.id,file)
    else files.delete(album.id)
    if(track?.album.id===album.id)fadeOut()
    track?.request.abort()
    const next={album,file,request:new AbortController()}
    track=next
    try{
      if(stream&&!file){
        fadeOut()
        next.status='loading'
        next.song=album.song
        next.stream=stream(album.id,next.request.signal,status=>{
          if(track!==next)return
          next.status=status
          publish()
        })
        next.stream.setVolume(volume)
        sync()
        return
      }
      if(!context){
        context=createContext()
        output=context.createGain()
        output.gain.value=volume/100
        output.connect(context.destination)
        context.onstatechange=sync
      }
      // resume must run during the pointer/keyboard event, before any await.
      if(context.state!=='running')context.resume().then(sync,publish)
      publish()
      const {buffer,song}=await load(next)
      // Decoding itself cannot be aborted when a new sleeve is selected.
      if(track!==next)return
      next.buffer=buffer
      next.song=song
      sync()
    }catch{
      if(track!==next)return
      next.failed=true
      publish()
    }
  }
  function setVolume(value){
    volume=value
    track?.stream?.setVolume(value)
    output?.gain.setTargetAtTime(value/100,context.currentTime,.012)
    publish()
  }
  function stop(){
    if(!track||disposed)return
    track.request.abort()
    track=null
    fadeOut()
    onChange({...initialSound,volume})
  }
  function dispose(){
    disposed=true
    track?.request.abort()
    track=null
    files.clear()
    if(context){
      context.onstatechange=null
      voice?.source.stop()
      context.close()
    }
  }
  return {select,stop,setVolume,dispose,contact(id){contact=id;sync()}}
}
