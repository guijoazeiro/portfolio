import {renameSync} from 'node:fs'
import {resolve} from 'node:path'
import {loadEnv} from 'vite'
import {encodeStreams} from './encodeStreams.mjs'

// Never export the development library. Only convert these three staged
// inputs when streaming has been explicitly enabled for the production build.
if(process.env.VERCEL!=='1'&&loadEnv('production',process.cwd(),'VITE_').VITE_QUARTO_STREAMING==='1'){
  const staging=await encodeStreams()
  renameSync(staging,resolve('dist/client/stream'))
}
