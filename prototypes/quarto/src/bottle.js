import * as T from 'three'

export const bottleHeight=.483,bottleRadius=.076

export function makeBottle(ctx,desk,top){
  const bottle=ctx.group(desk,-1.748,top,.23)
  bottle.name='Garrafa de água'
  const shadow=ctx.group(desk,bottle.position.x,top,bottle.position.z)
  const soft=ctx.shade(shadow,0,.001,0,.346,.34,.83)
  const contact=ctx.shade(shadow,0,.0015,0,.218,.218,.79)
  bottle.userData.placeShadow=(center,axis,surface)=>{
    const lift=Math.max(0,center.y-surface-bottleRadius-Math.abs(axis.y)*(bottleHeight/2-bottleRadius))
    shadow.position.set(center.x,surface,center.z)
    desk.worldToLocal(shadow.position)
    shadow.rotation.y=Math.atan2(axis.x,axis.z)
    shadow.scale.z=1+1.48*Math.hypot(axis.x,axis.z)
    soft.material.opacity=.83/(1+lift*7)
    contact.material.opacity=.79*Math.exp(-lift*22)
  }

  function turn(material,profile){
    const curve=profile.map(([radius,y])=>new T.Vector2(radius,y))
    const shell=ctx.mesh(bottle,new T.LatheGeometry(curve,64),material,0,0,0)
    shell.userData.movable=true
  }

  // One uninterrupted matte surface, from the rolled foot to the shoulder.
  turn(ctx.mat(0xb9bcb9,.64,.06),[
    [0,.003],[.053,.003],[.059,0],[.065,0],[.069,.001],[.073,.004],
    [.075,.008],[.076,.014],[.076,.343],[.0755,.355],[.074,.363],
    [.071,.371],[.066,.379],[.055,.391],[.051,.397],[.049,.402],
    [.048,.407],[.048,.414],[.047,.416],[0,.416]
  ])
  // A sliver of stainless steel remains visible under the screw cap.
  turn(ctx.mat(0xc3c4c2,.33,.62),[
    [.046,.414],[.048,.416],[.048,.421],[.047,.423],[.045,.426]
  ])
  turn(ctx.mat(0x24262a,.5,.04),[
    [0,.422],[.046,.422],[.047,.424],[.051,.425],[.053,.428],
    [.053,.477],[.052,.48],[.05,.482],[.046,.483],[0,.483]
  ])
}
