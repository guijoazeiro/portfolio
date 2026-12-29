import {get} from '@vercel/blob'
import {serveMusic} from '../lib/serveMusic.js'

export default {
  fetch(request){
    return serveMusic(request,get)
  }
}
