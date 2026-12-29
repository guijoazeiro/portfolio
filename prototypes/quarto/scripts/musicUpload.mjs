import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {albumIds,musicPath} from '../lib/musicPaths.js'
import {streamHeaders} from '../worker/index.js'

async function prepareAlbum(root,id){
  const playlist=await readFile(join(root,id,'play.m3u8'),'utf8')
  const parts=playlist.split(/\r?\n/).filter(line=>line&&!line.startsWith('#'))
  if(!playlist.startsWith('#EXTM3U')||!playlist.includes('#EXT-X-MAP:URI="init.mp4"')||
    !playlist.trimEnd().endsWith('#EXT-X-ENDLIST')||!parts.length||
    parts.some(file=>!/^part-\d{3,6}\.m4s$/.test(file))){
    throw new Error('Playlist incompleta ou inválida para '+id)
  }
  const files=[]
  const version=createHash('sha256').update(playlist)
  for(const name of ['init.mp4',...parts]){
    const data=await readFile(join(root,id,name))
    if(!data.length)throw new Error('Segmento vazio para '+id)
    version.update(data)
    files.push({name,data})
  }
  const prefix=version.digest('hex').slice(0,24)+'-'
  const updated=playlist.replace(/init\.mp4|part-\d+\.m4s/g,name=>prefix+name)
  return {id,files:files.map(({name,data})=>({name:prefix+name,data})),playlist:updated}
}

export async function uploadMusic(root,write){
  // Check the whole export before writing. Update each playlist last, so
  // a failed transfer can't point a listener at a half-uploaded record.
  const records=await Promise.all(albumIds.map(id=>prepareAlbum(root,id)))
  for(const {id,files,playlist} of records){
    async function save(name,data){
      const path=musicPath(id,name)
      if(!path)throw new Error('Nome de segmento inválido')
      await write(path,data,{
        access:'private',addRandomSuffix:false,allowOverwrite:true,
        contentType:streamHeaders(name)['Content-Type']
      })
    }
    for(let i=0;i<files.length;i+=4){
      await Promise.all(files.slice(i,i+4).map(({name,data})=>save(name,data)))
    }
    await save('play.m3u8',playlist)
  }
  return records.reduce((count,record)=>count+record.files.length+1,0)
}
