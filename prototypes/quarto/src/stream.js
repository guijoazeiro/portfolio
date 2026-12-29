// Use the browser's HLS player when available. On other browsers, load
// hls.js only on the first selection and buffer a few segments ahead.
export function openStream(id,signal,onState){
  const media=new Audio()
  media.loop=true
  media.preload='auto'
  media.disableRemotePlayback=true
  const url='./stream/'+id+'/play.m3u8'
  let hls,ready=false,contact=false
  function update(state){
    if(!signal.aborted)onState(state)
  }
  function start(){
    if(!ready||!contact||signal.aborted||!media.paused)return
    media.play().catch(error=>{
      if(contact&&!signal.aborted)update(error.name==='NotAllowedError'?'locked':'error')
    })
  }
  media.addEventListener('playing',()=>update('playing'),{signal})
  media.addEventListener('waiting',()=>update('loading'),{signal})
  media.addEventListener('error',()=>update('error'),{signal})
  signal.addEventListener('abort',()=>{
    media.pause()
    hls?.destroy()
    media.removeAttribute('src')
    media.load()
  },{once:true})
  async function prepare(){
    if(media.canPlayType('application/vnd.apple.mpegurl')){
      media.src=url
      ready=true
      return
    }
    const {default:Hls}=await import('hls.js/light')
    if(signal.aborted)return
    if(!Hls.isSupported())return update('error')
    hls=new Hls({maxBufferLength:12,maxMaxBufferLength:18,backBufferLength:6})
    hls.on(Hls.Events.ERROR,(_,data)=>{if(data.fatal)update('error')})
    hls.on(Hls.Events.MEDIA_ATTACHED,()=>{
      ready=true
      start()
    })
    hls.loadSource(url)
    hls.attachMedia(media)
  }
  prepare().catch(()=>update('error'))
  return {
    setVolume(level){
      media.volume=level/100
      media.muted=level===0
    },
    play(){contact=true;start()},
    pause(){contact=false;media.pause()}
  }
}
