import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import test from 'node:test'
import {albums} from '../src/pressings.js'
import {recordPlayer} from '../src/recordPlayer.js'

function setup(t,library,stream){
  const states=[],sources=[],requests=[]
  const context={
    state:'suspended',destination:{},currentTime:5,
    resume(){this.state='running';return Promise.resolve()},
    createGain(){
      return {
        gain:{setTargetAtTime(value){this.value=value}},
        connect(target){return target},disconnect(){}
      }
    },
    createBufferSource(){
      return {
        connect(target){return target},disconnect(){},
        start(){sources.push(this)},
        stop(when){this.stopped=when??true}
      }
    },
    async decodeAudioData(bytes){return bytes},
    close(){this.state='closed'}
  }
  t.mock.method(globalThis,'fetch',async(url,{signal})=>{
    requests.push({url,signal})
    const data=await readFile(new URL('../public/'+url,import.meta.url))
    return {ok:true,arrayBuffer:async()=>data}
  })
  const player=recordPlayer(state=>states.push(state),{createContext:()=>context,library,stream})
  t.after(()=>player.dispose())
  return {player,context,sources,requests,last:()=>states.at(-1)}
}

test('a gesture unlocks audio, then only needle contact starts the right loop',async t=>{
  const {player,context,sources,requests,last}=setup(t)
  assert.equal(context.state,'suspended')
  player.contact(null)
  assert.equal(requests.length,0)
  for(const album of albums){
    const count=sources.length
    const start=player.select(album)
    assert.equal(context.state,'running')
    await start
    assert.equal(last().state,'cueing')
    assert.equal(sources.length,count)
    player.contact(album.id)
    player.contact(album.id)
    assert.equal(last().state,'playing')
    assert.equal(sources.length,count+1)
    assert.ok(sources.at(-1).buffer.byteLength>0)
    assert.equal(sources.at(-1).loop,true)
    player.contact(null)
    assert.ok(sources.at(-1).stopped-context.currentTime<.03)
  }
  assert.equal(new Set(requests.map(r=>r.url)).size,3)
})

test('delayed decoding cannot resurrect a superseded record or a disposed player',async t=>{
  const {player,context,sources,requests,last}=setup(t)
  const pending=[]
  context.decodeAudioData=()=>new Promise(resolve=>pending.push(resolve))
  const file={name:'track.mp3',arrayBuffer:async()=>new ArrayBuffer(1)}
  const first=player.select(albums[0],file)
  player.contact(albums[0].id)
  await Promise.resolve()
  assert.equal(last().state,'loading')
  const next=player.select(albums[1],file)
  player.contact(null)
  player.contact(albums[1].id)
  await Promise.resolve()
  pending[0]('old')
  await first
  assert.equal(sources.length,0)
  pending[1]('selected')
  await next
  assert.deepEqual(sources.map(s=>s.buffer),['selected'])
  const final=player.select(albums[2],file)
  await Promise.resolve()
  player.dispose()
  pending[2]('late')
  await final
  assert.equal(context.state,'closed')
  assert.equal(sources.length,1)
  assert.equal(requests.length,0)
})

test('a local file stays with its LP, mute keeps the turntable running and reset restores the beat',async t=>{
  const {player,requests,sources,last}=setup(t)
  const own=new File(['local'],'meu-disco.mp3')
  player.contact(albums[1].id)
  await player.select(albums[1],own)
  assert.equal(last().file,own.name)
  assert.equal(requests.length,0)
  player.setVolume(0)
  assert.equal(last().volume,0)
  assert.equal(sources[0].stopped,undefined)
  player.contact(null)
  await player.select(albums[0])
  assert.equal(last().file,undefined)
  player.contact(albums[1].id)
  await player.select(albums[1])
  assert.equal(last().file,own.name)
  assert.equal(last().volume,0)
  assert.equal(requests.length,1)
  await player.select(albums[1],null)
  assert.equal(last().state,'playing')
  assert.equal(last().file,undefined)
  assert.equal(requests.length,2)
})

test('a failed local decode stays silent until the user chooses a playable source',async t=>{
  const {player,context,sources,last}=setup(t)
  const valid=context.decodeAudioData
  context.decodeAudioData=async()=>{throw new Error('invalid file')}
  player.contact(albums[0].id)
  await player.select(albums[0],new File([],'empty.mp3'))
  assert.equal(last().state,'error')
  assert.equal(sources.length,0)
  context.decodeAudioData=valid
  await player.select(albums[0],null)
  assert.equal(last().state,'playing')
})

test('each LP cues its library song, and clearing a manual override restores that song',async t=>{
  const {player,requests,sources,last}=setup(t,async id=>({title:'Faixa '+id,bytes:id}))
  for(const album of albums){
    const count=sources.length
    await player.select(album)
    assert.equal(sources.length,count)
    player.contact(album.id)
    assert.equal(sources.at(-1).buffer,album.id)
    assert.equal(last().song,'Faixa '+album.id)
    await player.select(album,new File(['override'],'outra.mp3'))
    assert.equal(last().file,'outra.mp3')
    assert.equal(last().song,undefined)
    await player.select(album,null)
    assert.equal(sources.at(-1).buffer,album.id)
    player.contact(null)
  }
  assert.equal(requests.length,0)
})

test('missing and undecodable library files fall back to the matching instrumental',async t=>{
  const {player,context,requests,last}=setup(t,async id=>{
    if(id===albums[1].id)return {title:'Bad file',bytes:null}
  })
  context.decodeAudioData=async bytes=>{
    if(!bytes)throw new Error('corrupt')
    return bytes
  }
  for(const album of albums){
    await player.select(album)
    player.contact(album.id)
    assert.equal(last().song,undefined)
    assert.equal(last().state,'playing')
    assert.equal(requests.at(-1).url,'./batidas/'+album.beat.toLowerCase()+'.mp3')
    player.contact(null)
  }
})

test('changing records aborts a library request without loading its fallback',async t=>{
  const {player,requests,sources}=setup(t,(id,signal)=>{
    if(id===albums[0].id)return new Promise((_,reject)=>{
      signal.addEventListener('abort',()=>reject(signal.reason))
    })
    return {title:id,bytes:id}
  })
  const first=player.select(albums[0])
  await player.select(albums[2])
  await first
  player.contact(albums[2].id)
  assert.deepEqual(sources.map(s=>s.buffer),[albums[2].id])
  assert.equal(requests.length,0)
})

test('stop fades the loop, preserves volume and starts the same local file from scratch on replay',async t=>{
  const {player,sources,context,last}=setup(t)
  const album=albums[1],file=new File(['local'],'minha.mp3')
  player.contact(album.id)
  await player.select(album,file)
  player.setVolume(26)
  player.stop()
  player.stop()
  assert.ok(sources[0].stopped-context.currentTime<.03)
  assert.deepEqual(last(),{state:'idle',volume:26,file:null})
  player.contact(null)
  await player.select(album)
  assert.equal(sources.length,1)
  player.contact(album.id)
  assert.equal(sources.length,2)
  assert.equal(last().file,file.name)
  assert.equal(last().volume,26)
  assert.equal(last().state,'playing')
})

test('stop aborts a pending switch and ignores late decoding and needle events',async t=>{
  const {player,sources,context,requests,last}=setup(t)
  await player.select(albums[0])
  player.contact(albums[0].id)
  let finish
  context.decodeAudioData=()=>new Promise(resolve=>{finish=resolve})
  const loading=player.select(albums[1],{name:'outra.mp3',arrayBuffer:async()=>new ArrayBuffer(1)})
  await Promise.resolve()
  player.stop()
  assert.ok(sources[0].stopped)
  player.contact(albums[1].id)
  finish('late')
  await loading
  assert.equal(last().state,'idle')
  assert.equal(sources.length,1)
  const next=player.select(albums[2])
  player.stop()
  assert.ok(requests.at(-1).signal.aborted)
  await next
  assert.equal(last().state,'idle')
  assert.equal(sources.length,1)
})

test('public playback waits for contact, preserves volume and destroys the stream on switch or stop',async t=>{
  const opened=[]
  const {player,requests,last}=setup(t,null,(id,signal,notify)=>{
    const media={id,signal,notify,play(){this.playing=true},pause(){this.playing=false},setVolume(v){this.volume=v}}
    opened.push(media)
    return media
  })
  for(const album of albums){
    const previous=opened.at(-1)
    await player.select(album)
    if(previous){
      assert.ok(previous.signal.aborted)
      previous.notify('error')
    }
    const current=opened.at(-1)
    assert.equal(current.id,album.id)
    assert.equal(current.playing,false)
    assert.equal(current.volume,last().volume)
    assert.equal(last().state,'cueing')
    player.contact(album.id)
    assert.equal(current.playing,true)
    assert.equal(last().state,'loading')
    current.notify('playing')
    assert.equal(last().state,'playing')
    assert.equal(last().song,album.song)
    assert.equal(last().streaming,true)
    player.setVolume(19)
    assert.equal(current.volume,19)
    player.contact(null)
    assert.equal(current.playing,false)
  }
  player.stop()
  opened.at(-1).notify('playing')
  assert.ok(opened.every(s=>s.signal.aborted))
  assert.equal(last().state,'idle')
  assert.equal(requests.length,0)
})

test('unlocking a stream reuses the prepared media and a file override stops it',async t=>{
  const streams=[]
  const {player,last}=setup(t,null,(id,signal,notify)=>{
    const media={signal,notify,starts:0,play(){this.starts++},pause(){},setVolume(){}}
    streams.push(media)
    return media
  })
  player.contact(albums[0].id)
  await player.select(albums[0])
  streams[0].notify('locked')
  assert.equal(last().state,'locked')
  await player.select(albums[0])
  assert.equal(streams.length,1)
  assert.equal(streams[0].starts,2)
  await player.select(albums[0],new File(['local'],'minha.mp3'))
  assert.equal(last().file,'minha.mp3')
  assert.equal(last().streaming,false)
  assert.ok(streams[0].signal.aborted)
  await player.select(albums[0],null)
  assert.equal(streams.length,2)
  assert.equal(last().streaming,true)
})
