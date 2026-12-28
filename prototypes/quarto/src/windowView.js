import * as T from 'three'
import { canvasMap, randomSequence } from './surfaces.js'

// Local dimensions shared by the city plane and the refraction calculation.
export const backdrop={width:2.9,height:3.08,z:-.052}

// Light positions follow the apartment windows of the 1254 × 1254 panorama.
// Night lights stay on the buildings. Water belongs to the glass in front.
function nightHighlights() {
  return canvasMap(1254, 1254, (ctx, width, height, random) => {
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, width, height)

    // Each row describes a facade: columns, first storey, spacing, count, pane size.
    const facades = [
      [[35, 48, 72], 797, 17, 4, 7, 8],
      [[123, 140, 156], 763, 14, 7, 6, 7],
      [[180, 204], 782, 37.5, 8, 8, 14],
      [[268, 298, 344, 362], 775, 37.5, 8, 15, 11],
      [[429, 442], 865, 13, 5, 5, 7],
      [[468, 494, 507], 796, 13, 8, 5, 7],
      [[534, 551, 564], 796, 12, 5, 6, 7],
      [[510, 532, 551], 882, 25, 8, 11, 9],
      [[624, 646, 666, 684], 884, 25, 9, 8, 10],
      [[708, 725, 739], 824, 12, 6, 6, 7],
      [[788, 816, 834, 850, 901], 732, 19.8, 10, 9, 8],
      [[788, 816, 836, 849], 930, 20, 4, 9, 8],
      [[969, 985, 1000], 871, 17, 9, 7, 8],
      [[1039, 1064, 1100, 1127], 880, 39.5, 6, 15, 12],
      [[1210, 1235], 883, 42, 7, 11, 14]
    ]
    ctx.save()
    ctx.shadowBlur = 13
    for (const [columns, y0, spacing, floors, w, h] of facades) {
      for (const x of columns) {
        for (let i = 0; i < floors; i++) {
          if (random() > .31) continue
          const y = y0 + i * spacing
          ctx.fillStyle = ctx.shadowColor = random() < .8 ? '#ffbb79' : '#a1d6ff'
          ctx.globalAlpha = .68 + random() * .32
          ctx.fillRect(x - w/2, y - h/2, w, h)
        }
      }
    }
    ctx.restore()
  })
}

const cityShader=`
  uniform sampler2D panorama;
  uniform sampler2D highlights;
  uniform float daylight;
  vec3 city(vec2 uv) {
    // The same texel supplies the geometry and shading detail at every hour.
    vec3 source = texture2D(panorama, uv).rgb;
    float luma = dot(source, vec3(0.2126, 0.7152, 0.0722));
    float horizon = smoothstep(0.37, 0.45, uv.y);
    float sky = max(smoothstep(0.47, 0.52, uv.y),
                    horizon * smoothstep(0.54, 0.94, source.b));
    vec3 buildings = vec3(0.001, 0.004, 0.013) + luma * vec3(0.026, 0.058, 0.128);
    vec3 clouds = vec3(0.011, 0.043, 0.162) + luma * vec3(0.053, 0.089, 0.17);
    vec3 night = mix(buildings, clouds, sky);
    vec3 color = mix(night, source, daylight);
    color += texture2D(highlights, uv).rgb * (1.0 - daylight);
    return color;
  }
`

export function windowView(landscape) {
  const highlights = nightHighlights()
  const material = new T.ShaderMaterial({
    uniforms: {
      panorama: { value: landscape },
      highlights: { value: highlights },
      daylight: { value: 0 }
    },
    toneMapped: false,
    vertexShader: `
      varying vec2 viewUV;
      void main() {
        viewUV = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 viewUV;
      ${cityShader}
      void main() {
        gl_FragColor = vec4(city(viewUV), 1.0);
        #include <colorspace_fragment>
      }
    `
  })
  material.addEventListener('dispose', () => {
    landscape.dispose()
    highlights.dispose()
  })
  return material
}

// The red and green channels encode the slope of each bead. Blue holds
// coverage and alpha holds the highlight, including the fine trails.
function rainMap(){
  const size=1280,random=randomSequence(1811)
  const bytes=new Uint8Array(size*size*4)
  for(let i=0;i<bytes.length;i+=4)bytes[i]=bytes[i+1]=128
  for(let i=0;i<2450;i++){
    const x=random()*size,y=random()*size
    const w=.65+random()**2*2.85,h=w*(1.15+random()*.55)
    const length=w>2.1&&random()<.24?14+random()*59:0
    const tilt=(random()-.5)*.12
    const gloss=.3+.7*random()
    for(let j=Math.floor(y-h);j<=y+h+length;j++){
      if(j<0||j>=size)continue
      const t=(j-y)/h
      const cx=x+tilt*(j-y)+.38*Math.sin(.17*(j-y))
      for(let k=Math.floor(cx-w);k<=cx+w;k++){
        if(k<0||k>=size)continue
        const s=(k-cx)/w
        const r=s*s*(1+.24*t)+t*t
        const trail=length&&t>0 ? Math.max(0,1-Math.abs(k-cx))*(1-(j-y)/(length+h)) : 0
        const coverage=Math.max(.45*trail,Math.min(1,(1-r)*2))
        const p=(j*size+k)*4
        if(coverage<=bytes[p+2]/255)continue
        const sparkle=Math.exp(-11*((s+.32)**2+(t-.39)**2))
        bytes[p]=128+112*s*coverage
        bytes[p+1]=128+112*Math.min(1,t)*coverage
        bytes[p+2]=255*coverage
        bytes[p+3]=255*gloss*(.21*trail+coverage*(.10+.66*sparkle+.08*Math.abs(s)))
      }
    }
  }
  const map=new T.DataTexture(bytes,size,size)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  return map
}

export function windowGlass(view,origin){
  const drops=rainMap()
  const glass=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{
      ...view.uniforms,
      drops:{value:drops},
      backdrop:{value:new T.Vector3(backdrop.width,backdrop.height,backdrop.z)},
      origin:{value:new T.Vector3(origin.x,origin.y,origin.z)}
    },
    vertexShader:`
      uniform vec3 origin;
      varying vec2 pane;
      varying vec3 local;
      varying vec3 eye;
      void main(){
        pane=uv;
        vec4 world=modelMatrix*vec4(position,1.);
        vec3 offset=world.xyz-origin;
        local=vec3(-offset.z,offset.y,offset.x);
        eye=vec3(-viewMatrix[2].z,viewMatrix[1].z,viewMatrix[0].z);
        gl_Position=projectionMatrix*viewMatrix*world;
      }
    `,
    fragmentShader:`
      ${cityShader}
      uniform sampler2D drops;
      uniform vec3 backdrop;
      varying vec2 pane;
      varying vec3 local;
      varying vec3 eye;
      void main(){
        vec2 edge=min(pane,1.-pane);
        float seal=1.-smoothstep(.008,.036,min(edge.x,edge.y));
        float grazing=pow(1.-clamp(eye.z,0.,1.),3.);
        vec2 ray=eye.xy/max(.15,eye.z);
        vec2 glassUV=.5+local.xy/backdrop.xy;
        vec4 bead=texture2D(drops,glassUV);
        float wet=bead.b*(1.-daylight);
        // Light reflected by the glass moves with the orthographic view.
        vec2 reflection=local.xy-1.35*ray;
        float warm=(1.-daylight)*exp(-.82*dot(reflection-vec2(2.4,-1.),reflection-vec2(2.4,-1.)));
        float sheen=1.-smoothstep(.0,.78,abs(reflection.x-.38*reflection.y+.84));
        float opacity=.016+.14*grazing+.044*sheen+.12*warm;
        vec3 tint=mix(vec3(.34,.52,.76),vec3(1.,.52,.21),warm);
        vec3 light=tint*opacity;
        if(wet>.001){
          // Project back to the panorama before refracting the view.
          vec2 bg=glassUV-ray*(local.z-backdrop.z)/backdrop.xy;
          vec3 refracted=city(bg+(bead.rg-.5)*.039);
          refracted*=.62;
          refracted+=vec3(.50,.69,.96)*bead.a;
          light=mix(light,refracted,wet);
          opacity=mix(opacity,1.,wet);
        }
        opacity=mix(opacity,1.,seal*.45);
        gl_FragColor=vec4(light/opacity,opacity);
        #include <colorspace_fragment>
      }
    `
  })
  glass.addEventListener('dispose',()=>drops.dispose())
  return glass
}
