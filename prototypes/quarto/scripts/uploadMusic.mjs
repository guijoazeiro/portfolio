import {existsSync} from 'node:fs'
import {rm} from 'node:fs/promises'
import {put} from '@vercel/blob'
import {encodeStreams} from './encodeStreams.mjs'
import {uploadMusic} from './musicUpload.mjs'

async function main(){
  const dryRun=process.argv.includes('--dry-run')
  if(!dryRun){
    if(existsSync('.env.local'))process.loadEnvFile('.env.local')
    if(!process.env.BLOB_READ_WRITE_TOKEN&&!(process.env.BLOB_STORE_ID&&process.env.VERCEL_OIDC_TOKEN)){
      throw new Error('Configure BLOB_READ_WRITE_TOKEN em .env.local ou use as credenciais OIDC do Blob privado.')
    }
  }
  const staging=await encodeStreams()
  try{
    const count=await uploadMusic(staging,dryRun?async()=>{}:put)
    console.log(dryRun?count+' arquivos HLS validados, sem envio.':count+' arquivos enviados ao Blob privado.')
  }finally{
    await rm(staging,{recursive:true,force:true})
  }
}

main().catch(error=>{
  console.error('Falha ao preparar as músicas.',error.message)
  process.exitCode=1
})
