import { makeChair } from './chair'
import { deskFurniture, padTop, top } from './desk'
import { makeComputer } from './computer'
import { makeMonitors } from './monitors'
import { makeKeyboard } from './keyboard'
import { makeMouse } from './mouse'
import { makeHeadphones } from './headphones'
import { makeBottle } from './bottle'

export function makeDesk(ctx){
  const {group,scene,box,cylinder,rod,black,brass,white,mat}=ctx
  const desk=group(scene,-1.054,0,-2.63)
  const steel=mat(0x28292c,.35,.48)
  deskFurniture(ctx,desk)
  makeComputer(ctx,desk,top)
  makeMonitors(ctx,desk,top)
  makeKeyboard(ctx,desk,padTop,top)
  makeMouse(ctx,desk,padTop)
  makeBottle(ctx,desk,top)
  makeHeadphones(ctx,desk)
  // The lanyards hang on the wall to the left of the setup.
  const badges=group(scene,...desk.position.toArray())
  for(let i=0;i<2;i++){
    const x=-1.922+i*.267
    cylinder(badges,brass,x,2.687,-.466,.04,.055).rotation.x=Math.PI/2
    for(const side of [-1,1])rod(badges,black,[x,2.688,-.448],[x+side*.044,2.106,-.464],.012)
    box(badges,steel,x,2.004,-.452,.155,.237,.026,.011)
    box(badges,white,x,1.964,-.436,.14,.139,.007)
    box(badges,black,x,1.928,-.431,.089,.012,.004)
  }
  makeChair(ctx)
  return desk
}
