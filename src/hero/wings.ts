import {Loom,V,PI,abs,sin,cos,sat,max,min,pow,chain,spline,bezier,type Pt,type Bind} from './bodyLoom'
import {gold,old,edgeGold,white,leaf,star,taper,jewel,mixShade} from './regalia'
import type {Rig} from './bodyRig'

/** Vanes are curved on both axes and stacked in three ranks of unequal coverts.
 * A smooth bone gradient across the fan eliminates hinge lines in upstroke. */
export function wings(b:Loom,r:Rig){
  for(const l of r.sides){
    const {s}=l
    const p=(x:number,y:number,z:number)=>V(s*x,y,z)
    const bind:Bind=q=>chain([l.plume,l.pinion,l.quill,l.fan],[.375,.81,1.306,1.86],abs(q.x))
    const arch=spline([
      p(.08,1.355,-.128),p(.24,1.39,-.169),p(.418,1.495,-.215),
      p(.685,1.775,-.267),p(.929,1.952,-.325),p(1.163,2.011,-.367),p(1.438,2.023,-.399),
      p(1.696,2.076,-.456),p(1.942,2.197,-.521)
    ])
    const end=spline([
      p(.343,.858,-.55),p(.554,.759,-.633),p(.787,.758,-.683),
      p(1.028,.809,-.712),p(1.323,.95,-.764),p(1.678,1.183,-.813),
      p(1.997,1.483,-.847),p(2.231,1.808,-.837),p(2.411,2.132,-.776),p(2.531,2.469,-.641)
    ])
    const quill=(root:Pt,tip:Pt,width:number,camber:number,back:number,index:number,rank:number,accent=false)=>{
      const length=tip.distanceTo(root)
      const ctrl=root.clone().lerp(tip,.52)
      const axis=tip.clone().sub(root).normalize()
      const cross=V(-axis.y*s,axis.x*s,0).normalize()
      ctrl.addScaledVector(cross,-camber)
      ctrl.z+=back
      const spine=bezier([root,ctrl,tip])
      const point=(u:number,t:number)=>{
        const c=spine(t)
        const vane=width*pow(max(.001,sin(t**.799*PI)),.689)
        const rib=1-abs(u)
        const w=vane*(u>0?.839:1.045)
        c.addScaledVector(cross,w*u)
        c.addScaledVector(axis,w*.245*abs(u))
        c.z+=w*(rib*.138+.096*(1-u*u)-.212*u)
        return c
      }
      const col=(u:number,v:number)=>{
        const t=sat(.23+.49*v+.13*cos(PI*u)+.103*sin(index*.9)+.058*rank)
        const c=accent?mixShade(0x1595ce,0x9effff,t):mixShade(rank===0?0x518dbb:0x75a4c2,0xfff9ed,t)
        return abs(u)<.141?mixShade(c,0xffffff,.29):c
      }
      const edges=rank===0?[-1,-.719,-.115,0,.101,.59,1]:[-1,-.399,0,.42,1]
      b.grid('wing',bind,col,edges,rank===0?14:10,point,{flip:s<0,uv:(u,t)=>[.5+.5*u,t]})
      if(rank===0||rank===2){
        b.cord(accent?'glow':'light',bind,accent?0x76ddff:0x6aabce,t=>point(0,.028+.917*t),t=>(.001+.0024*sin(t*PI))*min(1,length*2),10,4)
      }
    }
    for(let rank=0;rank<3;rank++){
      const count=[18,21,18][rank]
      for(let i=0;i<count;i++){
        const u=(.5+i)/count
        const root=arch((.014+u*.943)*[.972,.923,.819][rank])
        const tip=end(u)
        tip.lerp(root,[.001,.33,.655][rank]-.037*sin(i*1.71))
        root.y-=.011*rank
        tip.z+=.036*rank
        const width=(.122-.015*rank)*(.76+.249*sin(u*PI))+.011*cos(i*3.54)
        quill(root,tip,width,.027+.121*u,-.054+rank*.049,i,rank,rank===0&&(i===0||i===12||i===15))
      }
    }
    for(let j=0;j<6;j++){
      const u=.098+j*.125,a=arch(u)
      const tip=a.clone().add(p(.193+.213*u,.172+u*.056,.008))
      quill(a,tip,.047,+.049,.038,j,1)
    }
    // Gilded mantle curves from the shoulder crystal over the first joint.
    const center=(t:number)=>arch(.827*t).add(V(0,.013,.009))
    b.cord('steel',bind,0x3b4e75,center,t=>.051*(1-t*t)+.003,22,8,false,.72,V(0,0,1))
    for(const j of [-1,1]){
      const path=(t:number)=>center(t).add(V(0,.014-.021*t,j*(.037*(1-t)+.001)))
      leaf(b,bind,'pearl',white,path,V(0,0,j),t=>.034*(1-t*t)+.001,.012,29)
      b.cord('gold',bind,gold,t=>path(t).add(V(0,.031*(1-t),.007*j)),t=>.009*(1-t)+.001,26,6)
      for(let i=0;i<5;i++){
        const t=.063+.13*i
        const path=(v:number)=>arch(t+v*.226).add(V(0,-(.139-.018*i)*sin(v*PI*.97)-.019,(.076-.051*v)*j))
        b.cord('gold',bind,i%2?edgeGold:old,path,v=>.006*taper(v),14,5)
      }
      const n=V(0,0,j)
      const gem=arch(.314).add(V(0,-.078,j*.106))
      star(b,bind,gem,n,.081,.164,.022,true,true)
      jewel(b,bind,arch(.122).add(V(0,-.014,j*.058)),n,.035,.061,.021,.18,0,true)
    }
    // Long, thin aether shafts follow the tip arc.
    for(let j=0;j<3;j++){
      const line=spline([arch(.32+j*.11),arch(.545+j*.069).add(V(0,.107-j*.079,0)),p(1.969,2.031-.166*j,-.518),p(2.296+.233*j,2.117+.169*j,-.669)])
      b.cord('light',bind,0x38d3ff,line,t=>.0058*taper(t),24,4)
    }
  }
}
