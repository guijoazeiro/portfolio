import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import test from 'node:test'
import {localMusic} from '../scripts/localMusic.mjs'

// Test the dev middleware with a bundled beat, independent of the user's files.
const directory=fileURLToPath(new URL('../public/batidas/',import.meta.url))
const serve=localMusic({
  QUARTO_MUSIC_DIR:directory,
  QUARTO_RACIONAIS_FILE:'asfalto.mp3',
  QUARTO_RACIONAIS_TITLE:'Faixa de demonstração',
  QUARTO_JAY_Z_FILE:'missing.mp3',
  QUARTO_WESTSIDE_GUNN_FILE:'../batidas/moldura.mp3'
})

async function request({id='racionais',host='127.0.0.1:4179',address='127.0.0.1',site='same-origin',method='GET'}={}){
  const req={
    url:'/__quarto/music/'+id,method,
    socket:{remoteAddress:address},headers:{host,'sec-fetch-site':site}
  }
  const res={
    headers:{},
    setHeader(key,value){this.headers[key]=value},
    writeHead(status,headers){this.status=status;Object.assign(this.headers,headers);return this},
    end(data){this.body=data}
  }
  await serve(req,res,()=>assert.fail('unexpected fallthrough'))
  return res
}

test('a same-origin loopback request receives the configured MP3 and its display title',async()=>{
  const res=await request()
  assert.equal(res.status,200)
  assert.equal(res.headers['Content-Type'],'audio/mpeg')
  assert.equal(res.headers['Cache-Control'],'private, no-store')
  assert.equal(decodeURIComponent(res.headers['X-Quarto-Title']),'Faixa de demonstração')
  assert.ok(res.body.equals(await readFile(directory+'asfalto.mp3')))
})

test('the music route restricts access to local requests and configured filenames',async()=>{
  for(const options of [
    {site:'cross-site'},{site:'none'},{address:'192.0.2.5'},{host:'example.org'},
    {method:'POST'},{id:'other'},{id:'jay-z'},{id:'westside-gunn'},{id:'../asfalto.mp3'}
  ]){
    const res=await request(options)
    assert.equal(res.status,204)
    assert.equal(res.body,undefined)
    assert.equal(res.headers['X-Quarto-Title'],undefined)
  }
})
