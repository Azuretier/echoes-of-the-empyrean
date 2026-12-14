// Keep the static variant cache-friendly. Produce a second, in-memory bundle
// with no resource dependencies for users who prefer to play from disk.
import {build} from 'vite'
import fs from 'node:fs'
const read=p=>fs.readFileSync(p,'utf8')
const dist='dist'
const measure=process.argv.includes('--measure')
const input=measure?'measure.html':'index.html'
const output=measure?'Echoes-Benchmark.html':'Echoes.html'
const bundle=await build({mode:'portable',logLevel:'error',build:{write:false,assetsInlineLimit:100000000,rollupOptions:{input}}})
const entries=Array.isArray(bundle)?bundle.flatMap(x=>x.output):bundle.output
const entry=name=>{
  const file=entries.find(item=>item.fileName===name.replace(/^\.\//,''))
  if(!file)throw Error('Missing portable entry '+name)
  return file.type==='asset'?String(file.source):file.code
}
const credits=[
 ['Three.js','node_modules/three/LICENSE'],
 ['fflate','src/hero/bodyFFLATE-LICENSE.txt'],
 ['Zen Old Mincho (subset, Kaname Empyrean)','licenses/zenoldmincho-OFL.txt'],
 ['Cinzel (subset, Orbis Empyrean)','licenses/cinzel-OFL.txt'],
 ['VCSL · individual notes','src/audio/VCSL-CC0-1.0.txt'],
 ['VSCO · individual notes','src/audio/CC0-1.0.txt'],
 ['Source inventory','src/audio/library.json']
].map(([name,file])=>name+'\n\n'+read(file)).join('\n\n'+'–'.repeat(40)+'\n')
const moduleTag=/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/
const styleTag=/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/
let html=entry(input)
const match=html.match(moduleTag),style=html.match(styleTag)
if(!match||!style)throw new Error('Unexpected output markup')
const script=entry(match[1]).replace(/<\/script/ig,'<\\/script')
const css=entry(style[1])
html=html.replace(moduleTag,'').replace(styleTag,()=>'<style>'+css+'</style>')
const legal='<script type="text/plain" id="third-party-licenses">'+credits.replace(/<\/script/ig,'<\\/script')+'</script>'
const standalone=html.replace('</body>',()=>legal+'<script type="module">'+script+'</script></body>')
if(entries.length!==3)throw Error('Portable build includes a separate resource. Check the Vite inline limit.')
if(!measure)fs.writeFileSync(dist+'/NOTICE.txt',credits)
fs.writeFileSync(output,standalone)
console.log('Portable build ready:',output,(Buffer.byteLength(standalone)/1048576).toFixed(2),'MiB')
