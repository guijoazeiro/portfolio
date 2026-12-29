import assert from 'node:assert/strict'
import {mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import handler from '../api/stream.js'
import {albumIds} from '../lib/musicPaths.js'
import {serveMusic} from '../lib/serveMusic.js'
import {uploadMusic} from '../scripts/musicUpload.mjs'
import {albums} from '../src/pressings.js'

const origin='https://room.test'
const player={'Sec-Fetch-Site':'same-origin','Sec-Fetch-Dest':'empty'}
const request=(path,headers=player,method='GET')=>new Request(origin+path,{headers,method})

async function fixture(t){
  const root=await mkdtemp(join(tmpdir(),'quarto-stream-'))
  t.after(()=>rm(root,{recursive:true,force:true}))
  for(const id of albumIds){
    const dir=join(root,id)
    await mkdir(dir)
    await writeFile(join(dir,'play.m3u8'),'#EXTM3U\n#EXT-X-MAP:URI="init.mp4"\n#EXTINF:6,\npart-000.m4s\n#EXT-X-ENDLIST\n')
    await writeFile(join(dir,'init.mp4'),'init')
    await writeFile(join(dir,'part-000.m4s'),id)
    await writeFile(join(dir,'source.mp3'),'never upload')
  }
  return root
}

test('only private HLS media is uploaded, and each relative playlist URL works through the function',async t=>{
  assert.deepEqual(albumIds,albums.map(a=>a.id))
  const root=await fixture(t)
  const store=new Map()
  const count=await uploadMusic(root,async(key,data,options)=>{
    assert.equal(options.access,'private')
    assert.equal(options.addRandomSuffix,false)
    assert.ok(!key.endsWith('.mp3'))
    store.set(key,data)
  })
  assert.equal(count,9)
  async function read(key,options){
    assert.equal(options.access,'private')
    assert.equal(options.useCache,!key.endsWith('.m3u8'))
    assert.ok(store.has(key))
    const response=new Response(store.get(key))
    return {stream:response.body,headers:response.headers}
  }
  for(const id of albumIds){
    const list=await serveMusic(request('/api/stream?album='+id+'&file=play.m3u8'),read)
    assert.equal(list.status,200)
    assert.equal(list.headers.get('Content-Type'),'application/vnd.apple.mpegurl')
    const body=await list.text()
    assert.doesNotMatch(body,/https?:|\.mp3/)
    const init=body.match(/URI="([^"]+)"/)[1]
    const part=body.split('\n').find(line=>line.endsWith('.m4s'))
    for(const [file,value] of [[init,'init'],[part,id]]){
      const result=await serveMusic(request('/stream/'+id+'/'+file),read)
      assert.equal(await result.text(),value)
      assert.equal(result.headers.get('Cache-Control'),'private, no-store')
    }
  }
})

test('an interrupted update preserves the previous playable playlist and its segments',async t=>{
  const root=await fixture(t)
  const store=new Map()
  await uploadMusic(root,(key,data)=>store.set(key,data))
  const original=new Map(store)
  await writeFile(join(root,albumIds[0],'part-000.m4s'),'changed')
  await assert.rejects(uploadMusic(root,async(key,data)=>{
    if(key.endsWith('.m4s'))throw new Error('interrupted')
    store.set(key,data)
  }),/interrupted/)
  for(const [key,data] of original)assert.deepEqual(store.get(key),data)
})

test('navigation, foreign sites, writes, invalid ranges and unrelated private keys never reach Blob',async()=>{
  const path='/stream/racionais/play.m3u8'
  for(const [req,status] of [
    [request(path,{}),403],
    [request(path,{...player,'Sec-Fetch-Dest':'document'}),403],
    [request(path,{'Sec-Fetch-Site':'cross-site'}),403],
    [request(path,player,'POST'),405],
    [request(path,{...player,range:'bytes=0-2,4-6'}),416],
    [request('/api/stream?album=jay-z&file=..%2Fother.mp3'),404],
    [request('/stream/other/play.m3u8'),404],
    [request('/stream/jay-z/source.mp3'),404]
  ]){
    let read=false
    const res=await serveMusic(req,()=>{read=true})
    assert.equal(read,false)
    assert.equal(res.status,status)
  }
  assert.equal((await serveMusic(request(path),async()=>null)).status,404)
  const failed=await serveMusic(request(path),()=>{throw new Error('private details')})
  assert.equal(failed.status,502)
  assert.equal(await failed.text(),'')
})

test('the SDK receives the range but the player never sees credentials or the private URL',async t=>{
  const previous=process.env.BLOB_READ_WRITE_TOKEN
  const store=process.env.BLOB_STORE_ID
  process.env.BLOB_READ_WRITE_TOKEN='test_only_for_offline_storage'
  delete process.env.BLOB_STORE_ID
  t.after(()=>{
    if(previous===undefined)delete process.env.BLOB_READ_WRITE_TOKEN
    else process.env.BLOB_READ_WRITE_TOKEN=previous
    if(store!==undefined)process.env.BLOB_STORE_ID=store
  })
  const part='a'.repeat(24)+'-part-000.m4s'
  let upstream
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    upstream={url,headers:options.headers}
    return new Response('ab',{status:206,headers:{
      'Content-Range':'bytes 0-1/80','Content-Length':'2','Content-Disposition':'attachment',
      'Location':'https://private.test/file'
    }})
  })
  const res=await handler.fetch(request('/stream/jay-z/'+part,{...player,Range:'bytes=0-1',Authorization:'client'}))
  assert.equal(res.status,206)
  assert.equal(upstream.headers.get('range'),'bytes=0-1')
  assert.equal(upstream.headers.get('authorization'),'Bearer test_only_for_offline_storage')
  assert.match(upstream.url,/offline\.private\.blob\.vercel-storage\.com\/quarto\/hls\/jay-z\//)
  assert.equal(res.headers.get('content-range'),'bytes 0-1/80')
  assert.equal(res.headers.get('content-disposition'),null)
  assert.equal(res.headers.get('location'),null)
  assert.equal(res.headers.get('authorization'),null)
  assert.equal(await res.text(),'ab')
})
