import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { buildRoom, disposeRoom } from './model'
import { roomNavigation } from './deskCamera.js'
import { albumShelf } from './albumShelf.js'
import { ballControls } from './ballControls.js'

export function mountViewer(canvas,initialDay,{detail,previewIndex,ballButton,onHits,onReady,onError,onAreaChange,onMonitorChange,onAlbumChange,onContact}){
  const windowView=detail==='janela'
  const latchView=detail==='fecho'
  const wallView=detail==='paredes'
  const floorView=detail==='piso'
  const portraitView=detail==='pele'
  const recordsView=detail==='discos'
  const playerView=detail==='vitrola'
  const keyboardView=detail==='teclado'
  const headphonesView=detail==='fone'
  const bottleView=detail==='garrafa'
  let stopped=false, frame=0, scene,renderer,observer,controls,navigation,previewPlayer,football
  let room, from=Number(initialDay), daylight=from, to=from, changed=0
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)')
  function setDay(value){
    from=daylight
    to=Number(value)
    changed=performance.now()
    invalidate()
  }
  const camera=new T.OrthographicCamera(-6,6,4,-4,.1,70)
  const home=new T.Vector3(10,3.837,10.648)
  if(keyboardView)home.set(.37,1.95,1).setLength(15)
  // With an orthographic camera, shortening the orbit keeps the floor
  // and the chair behind the lens when looking up under the desk.
  if(headphonesView)home.set(.79,.09,1).setLength(.56)
  if(bottleView)home.set(.43,.30,1).setLength(.79)
  if(recordsView)home.set(.32,.32,1).setLength(5)
  if(playerView)home.set(.24,1.08,1).setLength(1.56)
  if(portraitView)home.set(1,.048,.17).setLength(2.5)
  if(floorView)home.set(.72,1.17,1).setLength(5.3)
  // Keep the lens between the chair and the planter in the skirting view.
  if(wallView)home.set(1,.33,.16).setLength(1.62)
  if(windowView)home.set(1,.11,.24).setLength(6)
  if(latchView)home.set(1,.21,.55).setLength(1.27)
  const center=new T.Vector3(0,1.48,0)
  const bounds=[]
  for(const x of [-3.74,3.74])for(const z of [-3.34,3.34]){
    bounds.push(new T.Vector3(x,-.258,z))
    if(z<0||x<0)bounds.push(new T.Vector3(x,4,z))
  }
  function invalidate(){
    if(stopped||frame||!scene)return
    frame=requestAnimationFrame(now=>{
      frame=0
      if(daylight!==to){
        const t=reducedMotion.matches?1:T.MathUtils.smoothstep(now-changed,0,950)
        daylight=T.MathUtils.lerp(from,to,t)
        room.setDaylight(daylight)
        if(t<1)invalidate()
      }
      previewPlayer?.update(now,true,false)
      football?.update(now)
      renderer.render(scene,navigation?.update(now)??camera)
    })
  }
  function fit(){
    const width=canvas.clientWidth,height=canvas.clientHeight
    if(!width||!height)return
    const pixelRatio=renderer.getPixelRatio()
    if(canvas.width!==Math.floor(width*pixelRatio)||canvas.height!==Math.floor(height*pixelRatio)){
      renderer.setSize(width,height,false)
    }
    const aspect=width/height
    let yMid=0,h
    if(detail){
      if(windowView)h=Math.max(1.67/aspect,1.97)
      else if(latchView)h=Math.max(.36/aspect,.53)
      else if(wallView)h=.34
      else if(floorView)h=Math.max(.88/aspect,1.17)
      else if(portraitView)h=Math.max(.73/aspect,1.115)
      else if(recordsView)h=Math.max(1.63/aspect,2.05)
      else if(playerView)h=Math.max(.77/aspect,.554)
      else if(bottleView)h=Math.max(.235/aspect,.355)
      else if(headphonesView)h=Math.max(.31/aspect,.32)
      else h=Math.max(.71/aspect,.485)
    }else{
      camera.updateMatrixWorld()
      const shift=controls.target.clone().sub(center)
      const projected=bounds.map(p=>p.clone().add(shift).applyMatrix4(camera.matrixWorldInverse))
      const rect=new T.Box3().setFromPoints(projected)
      const half=Math.max(rect.max.x,-rect.min.x)/aspect
      yMid=(rect.max.y+rect.min.y)/2
      h=Math.max(half*1.029,(rect.max.y-rect.min.y)*.515)
    }
    camera.top=yMid+h
    camera.bottom=yMid-h
    camera.left=-h*aspect
    camera.right=h*aspect
    camera.updateProjectionMatrix()
    navigation?.placeLabel()
    football?.place()
    invalidate()
  }
  const reset=()=>{
    if(!controls)return
    if(navigation?.active())return navigation.reset()
    camera.zoom=1
    controls.target.copy(center)
    camera.position.copy(home).add(center)
    controls.update()
    fit()
  }
  const zoom=amount=>{
    if(!controls)return
    if(navigation?.active())return navigation.zoom(amount)
    camera.zoom=T.MathUtils.clamp(camera.zoom*amount,controls.minZoom,controls.maxZoom)
    camera.updateProjectionMatrix()
    navigation?.placeLabel()
    football?.place()
    invalidate()
  }
  const keys=(e)=>{
    if(!controls)return
    if(navigation?.key(e)){
      e.preventDefault()
      return
    }
    if(navigation?.active())return
    if(football&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.repeat){
      if(/^[1-5]$/.test(e.key))return football.aimAt(Number(e.key))
      if(e.key.toLowerCase()==='b')return football.kick(e.shiftKey)
      if(e.key.toLowerCase()==='r')return football.reset()
    }
    const offset=camera.position.clone().sub(controls.target)
    const angles=new T.Spherical().setFromVector3(offset)
    switch(e.key){
      case 'ArrowRight': angles.theta+=.087;break
      case 'ArrowLeft': angles.theta-=.087;break
      case 'ArrowUp': angles.phi-=.065;break
      case 'ArrowDown': angles.phi+=.065;break
      case '+': case '=': zoom(1.18);break
      case '-': zoom(1/1.18);break
      case 'Home': case '0': reset();break
      default:return
    }
    if(e.key.startsWith('Arrow')){
      camera.position.setFromSpherical(angles).add(controls.target)
      controls.update()
    }
    e.preventDefault()
  }
  async function start(){
    renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2))
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFSoftShadowMap
    renderer.shadowMap.autoUpdate=false
    renderer.shadowMap.needsUpdate=true
    room=await buildRoom()
    scene=room.scene
    if(recordsView)room.hifi.getObjectByName('Vinil').visible=true
    room.setDaylight(daylight)
    if(stopped){disposeRoom(scene);return}
    // The optional close-up shares the room, lighting and orbit controls.
    if(keyboardView){
      scene.getObjectByName('Teclado mecânico').getWorldPosition(center)
      const mouseCenter=scene.getObjectByName('Mouse sem fio').getWorldPosition(new T.Vector3())
      center.lerp(mouseCenter,.23)
      center.y+=.04
    }
    if(headphonesView){
      scene.getObjectByName('Headphone').getWorldPosition(center)
      center.y-=.025
    }
    if(bottleView){
      scene.getObjectByName('Garrafa de água').getWorldPosition(center)
      center.y+=.242
    }
    if(recordsView){
      scene.getObjectByName('Estante de discos').getWorldPosition(center)
      center.y+=1.675
    }
    if(playerView){
      scene.getObjectByName('Toca-discos').getWorldPosition(center)
      center.y+=.153
      previewPlayer=albumShelf(room.hifi,invalidate,reducedMotion,onAlbumChange,onContact,previewIndex)
    }
    if(portraitView)scene.getObjectByName('Quadro do Pelé').getWorldPosition(center)
    if(floorView)center.set(.71,0,.81)
    if(wallView)center.set(-3.525,.196,-1.96)
    if(windowView)scene.getObjectByName('Janela').getWorldPosition(center)
    if(latchView){
      scene.getObjectByName('Fecho da janela').getWorldPosition(center)
      center.y-=.17
    }
    controls=new OrbitControls(camera,canvas)
    controls.enablePan=true
    controls.screenSpacePanning=true
    controls.zoomToCursor=true
    controls.rotateSpeed=.425
    controls.zoomSpeed=.728
    controls.minAzimuthAngle=.211
    controls.maxAzimuthAngle=1.324
    controls.minPolarAngle=keyboardView ? .33 : .965
    controls.maxPolarAngle=keyboardView?1.16:1.424
    if(headphonesView){
      controls.minAzimuthAngle=-.72
      controls.minPolarAngle=1.16
      controls.maxPolarAngle=1.89
    }
    if(bottleView){
      controls.minAzimuthAngle=-.5
      controls.minPolarAngle=.66
      controls.maxPolarAngle=1.49
    }
    if(recordsView||playerView){
      controls.minAzimuthAngle=-.58
      controls.maxAzimuthAngle=.92
      controls.minPolarAngle=playerView ? .24 : .89
      controls.maxPolarAngle=playerView?1.36:1.5
    }
    if(portraitView){
      controls.minAzimuthAngle=.57
      controls.maxAzimuthAngle=Math.PI-.57
      controls.minPolarAngle=1.03
      controls.maxPolarAngle=2.03
    }
    if(floorView){
      controls.minPolarAngle=.16
      controls.maxPolarAngle=1.24
    }
    if(wallView){
      controls.minAzimuthAngle=1.19
      controls.maxAzimuthAngle=1.72
      controls.minPolarAngle=.91
      controls.maxPolarAngle=1.37
    }
    if(windowView||latchView){
      controls.minAzimuthAngle=.76
      controls.maxAzimuthAngle=1.93
      controls.minPolarAngle=1.07
      controls.maxPolarAngle=1.8
    }
    controls.minZoom=.85
    controls.maxZoom=windowView?4.5:2.65
    if(!detail)navigation=roomNavigation({
      canvas,scene,desk:room.desk,hifi:room.hifi,camera,controls,invalidate,reducedMotion,
      onChange:area=>{
        if(area==='records')football?.restock(reducedMotion.matches)
        onAreaChange(area)
      },onMonitorChange,onAlbumChange,onContact
    })
    if(!detail)football=ballControls({room,button:ballButton,canvas,camera,renderer,invalidate,onHits})
    controls.addEventListener('change',fit)
    reducedMotion.addEventListener('change',invalidate)
    canvas.addEventListener('keydown',keys)
    observer=new ResizeObserver(fit)
    observer.observe(canvas)
    reset()
    renderer.render(scene,camera)
    onReady()
  }
  // Starting on the next frame avoids building a second context in StrictMode.
  const boot=requestAnimationFrame(()=>start().catch(e=>{if(!stopped){console.error(e);onError()}}))
  return {zoom,reset,setDay,visit:area=>navigation?.visit(area),stepAlbum:step=>navigation?.stepAlbum(step),
    resetBall:()=>football?.reset(),
    stopAlbum:()=>{
      if(previewPlayer)return previewPlayer.stop()
      football?.restock(reducedMotion.matches)
      navigation?.stopAlbum()
    },
    restartPreview:()=>previewPlayer?.select(previewIndex),
    visitMonitor:name=>navigation?.visitMonitor(name),dispose(){
    stopped=true
    cancelAnimationFrame(boot)
    cancelAnimationFrame(frame)
    observer?.disconnect()
    reducedMotion.removeEventListener('change',invalidate)
    canvas.removeEventListener('keydown',keys)
    navigation?.dispose()
    football?.dispose()
    controls?.dispose()
    if(scene)disposeRoom(scene)
    renderer?.dispose()
  }}
}
