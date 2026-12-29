import {allowPlayback,streamHeaders} from '../worker/index.js'
import {musicPath} from './musicPaths.js'

function failure(status){
  return new Response(null,{status,headers:{'Cache-Control':'private, no-store'}})
}

export async function serveMusic(request,read){
  const {headers,method,signal}=request
  const {host,pathname,searchParams}=new URL(request.url)
  if(!['GET','HEAD'].includes(method))return failure(405)
  if(!allowPlayback(method,headers.get('sec-fetch-site'),headers.get('sec-fetch-dest'),
    headers.get('referer'),host))return failure(403)

  // Vercel can preserve the incoming pathname or provide the rewrite params.
  const route=pathname.match(/^\/stream\/([^/]+)\/([^/]+)$/)
  const album=route?route[1]:searchParams.get('album')
  const file=route?route[2]:searchParams.get('file')
  const key=musicPath(album,file)
  if(!key)return failure(404)
  const range=headers.get('range')
  if(range&&!/^bytes=(?:\d+-\d*|-\d+)$/.test(range))return failure(416)

  try{
    const result=await read(key,{
      access:'private',abortSignal:signal,
      // Playlists point to immutable, versioned parts. Always read the latest list.
      useCache:file!=='play.m3u8',
      headers:range?{Range:range}:undefined
    })
    if(!result)return failure(404)
    const outgoing=new Headers(streamHeaders(file))
    for(const name of ['content-length','content-range','accept-ranges']){
      const value=result.headers.get(name)
      if(value)outgoing.set(name,value)
    }
    // Never forward authorization, the private URL, or download dispositions.
    if(method==='HEAD')await result.stream.cancel()
    return new Response(method==='HEAD'?null:result.stream,{
      status:outgoing.has('content-range')?206:200,headers:outgoing
    })
  }catch{
    return failure(502)
  }
}
