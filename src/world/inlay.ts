import * as T from 'three'

/** Cast brass and lapis floor inlay. Draw once at load, then sample the
 * mip chain, keeping the hairline grooves legible at grazing angles. */
export function inlay(){
  const el=document.createElement('canvas')
  el.width=el.height=2048
  const g=el.getContext('2d')!
  g.translate(1024,1024)
  const brass='#d29b4e', honey='#ffe19d', slate='#395278', dark='#725139', lapis='#153c51'
  const circle=Math.PI*2
  function run(n:number,fn:(i:number)=>void,offset=0){
    g.save()
    g.rotate(offset)
    for(let i=0;i<n;i++){
      fn(i);g.rotate(circle/n)
    }
    g.restore()
  }
  function outline(color:string,width:number,fill?:string){
    if(fill){g.fillStyle=fill;g.fill()}
    g.lineWidth=width;g.strokeStyle=color;g.stroke()
  }
  function ring(r:number,width:number,c:string){
    g.beginPath();g.arc(0,0,r,0,circle);outline(c,width)
  }
  function cut(points:number[],color:string,width:number,fill?:string){
    g.beginPath()
    for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1])
    if(fill)g.closePath()
    outline(color,width,fill)
  }
  ring(980,64,slate);ring(1008,16,dark);ring(1010,7,brass)
  ring(952,13,dark);ring(951,6,honey)
  ring(930,4,brass);ring(914,6,dark)
  run(96,i=>{
    const y=980
    if(i%3===0){
      cut([0,y+21,24,y,0,y-21,-24,y],honey,3,brass)
      cut([0,y+11,13,y,0,y-11,-13,y],lapis,2,lapis)
    }else{
      cut([-26,y-7,0,y+9,26,y-7],brass,5)
      cut([0,910,0,900],dark,4)
    }
  })
  ring(709,8,brass)
  ring(689,4,slate)
  run(16,i=>{
    const p=i%2===0
    g.beginPath()
    g.moveTo(-167,692)
    g.bezierCurveTo(-104,726,-28,764,0,894)
    g.bezierCurveTo(28,764,104,726,167,692)
    outline(p?dark:slate,p?9:6);outline(brass,4)
    cut([0,730,25,784,0,825,-25,784],dark,4,brass)
    cut([0,748,12,782,0,800,-12,782],honey,3,lapis)
  })
  run(8,i=>{
    g.beginPath()
    g.arc(0,380,304,0,circle)
    outline(slate,5);outline(brass,2)
    if(i%2===0){
      cut([0,666,-29,570,0,586,29,570],slate,5,brass)
      cut([0,559,-15,510,0,518,15,510],dark,5,honey)
    }
  })
  ring(370,32,lapis);ring(351,13,brass);ring(389,12,dark);ring(390,4,brass)
  run(72,i=>cut([0,358,0,i%3?371:383],honey,4))
  run(4,()=>{
    cut([0,466,-51,76,0,96,51,76],slate,5,brass)
    cut([0,426,0,97,41,78],honey,4,honey)
  },Math.PI/4)
  run(4,()=>{
    cut([0,554,-54,64,-118,0,118,0,54,64],dark,10,lapis)
    cut([0,525,0,106,31,92],brass,6,brass)
    cut([0,490,-32,94],honey,4)
  })
  cut([0,174,174,0,0,-174,-174,0],honey,7,brass)
  cut([0,131,131,0,0,-131,-131,0],dark,12,lapis)
  run(4,()=>cut([0,106,-17,22,0,0,17,22],honey,4,honey))
  const texture=new T.CanvasTexture(el)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=8
  return texture
}

/** Narrow, leaded lancets with an alabaster surround. Baked into each of
 * the very numerous distant bays to retain their window detail on Low. */
export function lancet(){
  const el=document.createElement('canvas')
  el.width=256;el.height=1024
  const c=el.getContext('2d')!
  const slab=c.createLinearGradient(0,0,0,1024)
  slab.addColorStop(0,'#938676');slab.addColorStop(.118,'#efe5d1')
  slab.addColorStop(.63,'#cfd2d3');slab.addColorStop(.97,'#94abc0');slab.addColorStop(1,'#b9bdc2')
  c.fillStyle=slab;c.fillRect(0,0,256,1024)
  c.lineJoin='round'
  function line(x:number,y:number,u:number,v:number,col:string,w:number){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=col;c.stroke()
  }
  function cut(dx:number,y:number,h:number,r:number,color:string,stroke:string,w:number){
    c.beginPath()
    c.moveTo(dx-r,y+h)
    c.lineTo(dx-r,y+h*.29)
    c.bezierCurveTo(dx-r,y+h*.17,dx-r*.36,y+h*.08,dx,y)
    c.bezierCurveTo(dx+r*.36,y+h*.08,dx+r,y+h*.17,dx+r,y+h*.29)
    c.lineTo(dx+r,y+h)
    c.closePath()
    c.fillStyle=color;c.fill();c.strokeStyle=stroke;c.lineWidth=w;c.stroke()
  }
  cut(128,92,783,103,'#8692a2','#fff2c4',14)
  cut(128,116,744,85,'#c2cfd5','#614d40',8)
  cut(128,153,689,73,'#1a4460','#d1a568',7)
  for(const x of [88,168]){
    cut(x,306,521,33,'#255678','#a4aac1',5)
    cut(x,342,466,25,'#477e9d','#123b54',4)
    for(let y=401;y<803;y+=70){
      c.fillStyle='#599eb2'; c.fillRect(x-21,y,24,56)
      line(x-22,y,x+22,y,'#709fbd',4)
    }
  }
  line(128,285,128,830,'#d5b272',8)
  for(let i=0;i<5;i++){
    const y=384+i*84
    line(64,y,194,y,'#113449',6)
  }
  c.beginPath();c.arc(128,268,39,0,Math.PI*2);c.fillStyle='#84ced6';c.fill();c.strokeStyle='#f3ca74';c.lineWidth=8;c.stroke()
  c.beginPath();c.moveTo(128,192);c.lineTo(157,268);c.lineTo(128,344);c.lineTo(99,268);c.closePath()
  c.fillStyle='#fff3bf';c.fill()
  for(const x of [12,244]){
    line(x,0,x,1024,'#767879',24)
    line(x,0,x,1024,'#e4ddcd',17)
    line(x,0,x,1024,'#fff7d3',5)
  }
  for(const y of [16,61,903,990]){
    line(0,y,256,y,'#856953',13)
    line(0,y-4,256,y-4,'#ffdb8b',7)
  }
  const tex=new T.CanvasTexture(el)
  tex.colorSpace=T.SRGBColorSpace
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.anisotropy=2
  return tex
}
