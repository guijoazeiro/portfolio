import {constants} from 'node:fs'
import {open} from 'node:fs/promises'
import {basename,join} from 'node:path'
import {albumIds} from '../lib/musicPaths.js'

const loopback=new Set(['127.0.0.1','::1','::ffff:127.0.0.1'])
const prefix='/__quarto/music/'

// Vite may also serve the room on the LAN. Only a same-origin request on
// this computer can read one of the three explicitly configured files.
export function localMusic(env){
  const tracks=new Map()
  for(const id of albumIds){
    const key='QUARTO_'+id.toUpperCase().replaceAll('-','_')
    const file=env[key+'_FILE']
    if(!env.QUARTO_MUSIC_DIR||!file||basename(file)!==file||!file.toLowerCase().endsWith('.mp3'))continue
    tracks.set(prefix+id,{
      path:join(env.QUARTO_MUSIC_DIR,file),
      title:env[key+'_TITLE']||file.slice(0,-4)
    })
  }
  return async function serveTrack(req,res,next){
    if(!req.url.startsWith(prefix))return next()
    res.setHeader('Cache-Control','private, no-store')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    const track=tracks.get(req.url)
    const local=loopback.has(req.socket.remoteAddress)&&
      /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host)&&
      req.headers['sec-fetch-site']==='same-origin'
    if(!local||req.method!=='GET'||!track){
      res.writeHead(204).end()
      return
    }
    let handle
    try{
      handle=await open(track.path,constants.O_RDONLY|constants.O_NOFOLLOW)
      const stat=await handle.stat()
      if(!stat.isFile()||!stat.size)return res.writeHead(204).end()
      const data=await handle.readFile()
      res.writeHead(200,{
        'Content-Type':'audio/mpeg',
        'X-Quarto-Title':encodeURIComponent(track.title)
      }).end(data)
    }catch{
      // Missing and unreadable records fall back to the bundled beat.
      res.writeHead(204).end()
    }finally{
      await handle?.close()
    }
  }
}
