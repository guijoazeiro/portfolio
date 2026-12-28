import * as T from 'three'

export function makeBottle(ctx,desk,top){
  const bottle=ctx.group(desk,-1.748,top,.23)
  bottle.name='Garrafa de água'
  ctx.shade(bottle,0,.001,0,.346,.34,.83)
  ctx.shade(bottle,0,.0015,0,.218,.218,.79)

  function turn(material,profile){
    const curve=profile.map(([radius,y])=>new T.Vector2(radius,y))
    ctx.mesh(bottle,new T.LatheGeometry(curve,64),material,0,0,0)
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
