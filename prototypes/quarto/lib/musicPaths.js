export const albumIds=['racionais','jay-z','westside-gunn']

// This is the entire public playback surface, even if the store holds
// other files. A request can never supply a Blob URL or arbitrary key.
export function musicPath(album,file){
  if(!albumIds.includes(album))return null
  if(file!=='play.m3u8'&&!/^[a-f0-9]{24}-(?:init\.mp4|part-\d{3,6}\.m4s)$/.test(file))return null
  return 'quarto/hls/'+album+'/'+file
}
