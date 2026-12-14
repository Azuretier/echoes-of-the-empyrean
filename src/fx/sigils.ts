import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from 'three'

/**
 * The resonant seal. Drawn locally at startup, no network or fonts. Four
 * cardinal lancets divide a curling lunar orbit from a band of pseudo-script.
 */
export function sigilTexture() {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const c=canvas.getContext('2d')!
  c.translate(512,512)
  c.strokeStyle=c.fillStyle='#fff'
  c.lineJoin='round'
  const tau=Math.PI*2
  const circle=(x:number,y:number,r:number,width:number,a=0,b=tau)=>{
    c.lineWidth=width
    c.beginPath();c.arc(x,y,r,a,b);c.stroke()
  }
  const chain=(points:number[],width:number,fill=false)=>{
    c.lineWidth=width
    c.beginPath()
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    if(fill)c.fill();else c.stroke()
  }
  const flower=(y:number,w:number,h:number,scale=.22)=>{
    chain([0,y-h,w*scale,y-w*scale,w,y,w*scale,y+w*scale,0,y+h,-w*scale,y+w*scale,-w,y,-w*scale,y-w*scale],1,true)
  }
  circle(0,0,480,5);circle(0,0,466,2.7)
  circle(0,0,404,4);circle(0,0,392,2.3)
  circle(0,0,315,4);circle(0,0,302,2)
  circle(0,0,194,3.3)
  for(let i=0;i<4;i++){
    c.save();c.rotate(i*tau/4)
    circle(0,-219,137,3.8,.32,Math.PI-.32)
    circle(0,-216,126,2.25,.51,Math.PI-.51)
    chain([0,-487,39,-405,0,-337,-39,-405,0,-487],5)
    chain([0,-410,0,-154,68,-85,0,-108,-68,-85,0,-154],3.8)
    chain([-263,-203,0,-346,263,-203],4)
    flower(-409,29,55);flower(-289,25,51)
    circle(0,-381,82,2.5,.32,Math.PI-.32)
    c.rotate(tau/8)
    chain([0,-417,19,-369,0,-306,-19,-369,0,-417],3.4)
    flower(-369,16,37)
    chain([-86,-193,0,-326,86,-193,0,-249,-86,-193],4)
    circle(0,-289,17,3);flower(-289,12,19)
    circle(0,-158,76,3.5,.66,Math.PI-.66)
    c.restore()
  }
  for(let i=0;i<64;i++){
    c.save();c.rotate(i*tau/64)
    if(i%16!==0){
      const a=8+((i*71)%15),b=13+(i%5)
      chain([-10,-453,-10,-414,a-7,-424,a-7,-452,-10,-453],3.8)
      chain([-10,-452,a-7,-424,-12,-424],2.5)
      if(i%4===0)chain([-b,-442,11,-446,19,-431],3.1)
      if(i%3===1)circle(0,-412,4,2.5)
    }
    c.rotate(tau/128)
    chain([0,-467,0,i%4?-458:-450],3.5)
    if(i%8!==0)circle(0,-332,i%2?2:4,2.5)
    c.restore()
  }
  flower(0,104,163,.24)
  c.rotate(tau/8);flower(0,84,84,.13)
  const t=new CanvasTexture(canvas)
  t.name='Twelve lunar orbit · seal'
  t.anisotropy=4
  t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter
  return t
}
