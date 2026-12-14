import fs from 'node:fs'
import {validateBytes} from 'gltf-validator'
let dir=process.argv[2]||'draft'
let glb=fs.readFileSync(dir+'/Lucia.glb')
const json=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString())
fs.writeFileSync(dir+'/layout.json',JSON.stringify(json,null,2))
console.log(json.skins?.length,json.skins?.[0].joints.length,json.meshes.length,json.animations?.map(x=>[x.name,x.channels.length]),json.images.length)
const out=await validateBytes(new Uint8Array(glb),{uri:'Lucia.glb',maxIssues:25000,writeTimestamp:false})
fs.writeFileSync(dir+'/validation.json',JSON.stringify(out,null,2))
const iss=out.issues
console.log(out.info)
console.log(iss.numErrors,iss.numWarnings,iss.numInfos,iss.numHints)
for(let code of new Set(iss.messages.map(x=>x.code))){
 const group=iss.messages.filter(e=>e.code===code)
 console.log(group.length,group[0])
}
