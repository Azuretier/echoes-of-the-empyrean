import * as T from 'three'

// A shallow turned lapis base, fluted along the rim. The inlay is specified
// in object space so the tapered outer faces carry the same engravings.
export function dais(hue:{value:number}){
  const v=(radius:number,height:number)=>new T.Vector2(radius,height)
  const profile=[
    v(.0001,-.225),v(2.135,-.225),v(2.159,-.217),v(2.223,-.158),
    v(2.247,-.154),v(2.25,-.147),v(2.234,-.14),v(2.239,-.133),
    v(2.27,-.101),v(2.283,-.096),v(2.287,-.09),v(2.276,-.084),
    v(2.279,-.079),v(2.382,-.06),v(2.392,-.054),v(2.397,-.046),
    v(2.397,-.034),v(2.391,-.028),v(2.365,-.021),v(2.36,-.014),
    v(2.353,-.008),v(2.342,-.004),v(2.323,-.002),v(2.291,-.002),
    v(2.277,-.004),v(2.254,-.004),v(2.246,-.002),v(2.223,-.002),
    v(2.21,-.004),v(.001,-.004)
  ]
  const g=new T.LatheGeometry(profile,160)
  const m=new T.MeshStandardMaterial({metalness:.54,roughness:.375,envMapIntensity:.59})
  m.customProgramCacheKey=()=> 'stardial-1'
  m.onBeforeCompile=shader=>{
    shader.uniforms.tempHue=hue
    shader.vertexShader='varying vec3 vDais;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vDais=position;
    `)
    shader.fragmentShader=`
      varying vec3 vDais;
      uniform float tempHue;
      float pinstripe(float dist,float width){
        float a=clamp(.6*fwidth(dist),.0002,.14);
        return 1.-smoothstep(width-a,width+a,abs(dist));
      }
      float speckle(vec2 u) {
        vec3 p=fract(vec3(u.xyx)*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float stone(vec2 st){
        vec2 c=floor(st);vec2 s=fract(st);
        s=s*s*(3.-2.*s);
        return mix(mix(speckle(c),speckle(c+vec2(1.,0.)),s.x),mix(speckle(c+vec2(0.,1.)),speckle(c+1.),s.x),s.y);
      }
      `+shader.fragmentShader
      .replace('#include <color_fragment>',`
        vec2 ledge=vDais.xz;
        float r=length(ledge);
        float face=atan(ledge.y,ledge.x)+3.14159265;
        
        float star=r*(1.+.391*abs(sin(face*4.)));
        float stratum=stone(ledge*vec2(1.1,2.08));
        float streak=stone(ledge*5.+stratum);
        float grain=stone(ledge*38.+streak);
        float lapis=stratum+.44*streak+.17*grain;
        float thin=1.-smoothstep(.006,.062,abs(lapis-.849));
        vec3 mineral=vec3(.008,.022,.074);
        if(tempHue>.5)mineral=vec3(.045,.022,.038);
        if(tempHue>1.5)mineral=vec3(.017,.011,.061);
        mineral*=.37+.28*grain+.76*lapis;
        mineral+=vec3(.002,.012,.022)*thin;
        mineral*=.80+.12*(1.-smoothstep(.18,.69,r))+.18*cos(r*6.)*cos(r*1.75);
        float arc=abs(sin(face*6.));
        float petal=abs(arc*.076-abs(r-2.017));
        float cuts=pinstripe(r-2.02,.006)+pinstripe(r-1.72,.006);
        float inlay=pinstripe(r-.748,.003)+pinstripe(r-.783,.007)+pinstripe(star-1.34,.004);
        inlay+=.34*pinstripe(star-1.25,.004)+pinstripe(r-1.124,.004);
        inlay+=.9*pinstripe(r-1.47,.006)+pinstripe(r-1.495,.002);
        inlay+=pinstripe(r-1.85,.014)+pinstripe(r-1.812,.004);
        inlay+=pinstripe(petal,.005)+.68*pinstripe(petal-.015,.003);
        inlay+=pinstripe(r-2.158,.004)+pinstripe(r-2.202,.008);
        inlay+=pinstripe(r-2.237,.008)+pinstripe(r-2.317,.015);
        float mosaic=(1.-smoothstep(.003,.024,abs(sin(face*12.))))*smoothstep(.89,1.71,r)*step(r,2.33);
        mineral*=1.-.53*min(1.,cuts+.49*mosaic);
        float rim=1.-smoothstep(-.031,-.006,vDais.y);
        float lamp=pinstripe(vDais.y+.093,.0033)+pinstripe(vDais.y+.049,.0044);
        float edge=pinstripe(vDais.y+.03,.007)+pinstripe(vDais.y+.15,.005)+pinstripe(vDais.y+.112,.004);
        float filigree=mix(min(1.,inlay),min(1.,edge+lamp),rim);
        vec3 gold=vec3(.578,.354,.122)*(.47+.33*grain+.23*streak);
        diffuseColor.rgb=mix(mineral,gold,filigree);
        float opal=pinstripe(arc,.13)*pinstripe(r-2.018,.032)+pinstripe(r-1.768,.009);
        opal*=1.-rim;
        diffuseColor.rgb+=opal*vec3(.007,.242,.45);
      `)
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=mix(.48,.91,filigree);')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=.294+.135*grain-.074*filigree;')
      .replace('#include <emissivemap_fragment>',`
        totalEmissiveRadiance+=opal*vec3(.014,.119,.16)+rim*lamp*vec3(.246,.142,.05);
        totalEmissiveRadiance+=min(1.,filigree)*gold*.27;
      `)
  }
  const pedestal=new T.Mesh(g,m)
  pedestal.receiveShadow=true
  return pedestal
}
