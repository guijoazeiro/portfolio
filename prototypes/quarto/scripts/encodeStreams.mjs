import {execFileSync} from 'node:child_process'
import {lstatSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {resolve} from 'node:path'
import {albums} from '../src/pressings.js'

// Both local preview and the one-time upload start from the three staged MP3s.
// Never read an arbitrary file from the user's development library.
export async function encodeStreams(){
  const {default:ffmpeg}=await import('@ffmpeg-installer/ffmpeg')
  const inputs=albums.map(({id})=>{
    const source=resolve('privado/mp3',id+'.mp3')
    if(!lstatSync(source,{throwIfNoEntry:false})?.isFile())throw new Error('MP3 ausente ou inválido para '+id)
    return {id,source}
  })
  const staging=mkdtempSync(resolve('privado','hls-'))
  try{
    for(const {id,source} of inputs){
      const cwd=resolve(staging,id)
      mkdirSync(cwd)
      execFileSync(ffmpeg.path,[
        '-nostdin','-v','error','-i',source,'-map','0:a:0','-map_metadata','-1',
        '-c:a','aac','-b:a','160k','-f','hls','-hls_time','6','-hls_playlist_type','vod',
        '-hls_segment_type','fmp4','-hls_segment_filename','part-%03d.m4s','play.m3u8'
      ],{cwd,stdio:'inherit'})
      console.log('HLS pronto para '+id)
    }
    return staging
  }catch(error){
    rmSync(staging,{recursive:true,force:true})
    throw error
  }
}
