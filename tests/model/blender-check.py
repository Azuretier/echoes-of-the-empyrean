"""Run Blender in background mode with --python-exit-code 1 and an absolute output path after --."""
from pathlib import Path
import json,sys,math,bpy
from mathutils import Vector
out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
def log(*args):print('CHECK',*args,flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
bpy.ops.import_scene.gltf(filepath=str(out/'Lucia.glb'))
scene.frame_set(0)
meshes=[o for o in scene.objects if o.type=="MESH" and o.name.startswith('Lucia')]
rigs=[o for o in scene.objects if o.type=='ARMATURE']
skin=next(o for o in meshes if o.name.startswith("Lucia_Face"))
info=dict(version=bpy.app.version_string,armatures=len(rigs),materials=len(bpy.data.materials),meshes=len(meshes),
   bones=[len(o.data.bones) for o in rigs],actions=[a.name for a in bpy.data.actions],
   clips=[t.name for t in rigs[0].animation_data.nla_tracks],
   morphs=[m.name for m in skin.data.shape_keys.key_blocks])
log(info)
log('meshes',[(o.name,len(o.data.polygons)) for o in meshes])
assert info['bones']==[59] and info['meshes']==34
assert set(info['clips'])=={'Atelier','Walk','Run','Flight','Wings','Oath'}
assert all(k in info['morphs'] for k in ['blink','jaw','eyes','nose','relief','blinkEyes'])
(out/'blender.json').write_text(json.dumps(info,ensure_ascii=False,indent=2))
scene.render.engine='CYCLES'
scene.cycles.device='CPU'
scene.cycles.samples=5
scene.cycles.max_bounces=3
scene.cycles.transparent_max_bounces=14
scene.cycles.use_denoising=False
scene.cycles.use_adaptive_sampling=False
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.film_transparent=False
world=scene.world=bpy.data.worlds.new('Test')
world.use_nodes=True
env=world.node_tree.nodes.get('Background')
env.inputs[0].default_value=(.076,.148,.279,1)
env.inputs[1].default_value=1
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
def area(n,pos,aim,power,size,color):
 light=bpy.data.lights.new(n,type='AREA')
 light.energy=power
 light.color=color
 light.shape='DISK'
 light.size=size
 o=bpy.data.objects.new(n,light)
 scene.collection.objects.link(o)
 o.location=pos
 o.rotation_euler=(Vector(aim)-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',(-1.2,-2.0,2.7),(0,0,1.5),115,1.55,(1,.825,.72))
area('Soft',(1.5,-1.8,1.6),(0,0,1.4),70,2.6,(.68,.87,1))
area('Rim',(1.3,.89,2.2),(0,0,1.3),208,1.15,(.58,.81,1))
area('Fill',(-1.6,-1.1,.35),(0,0,1.3),42,1.1,(1,.9,.76))
cam=bpy.data.objects.new('Camera',bpy.data.cameras.new('Camera'))
scene.collection.objects.link(cam)
scene.camera=cam
def capture(name,aim,eye,lens,w,h):
 scene.render.resolution_x=w
 scene.render.resolution_y=h
 cam.data.lens=lens
 cam.data.clip_start=.01
 cam.location=eye
 cam.rotation_euler=(Vector(aim)-cam.location).to_track_quat('-Z','Y').to_euler()
 scene.render.filepath=str(out/(name+'.png'))
 bpy.ops.render.render(write_still=True)
 log(name,'ok')
capture('portrait',(0,-.015,1.616),(.243,-.745,1.664),70,680,600)
capture('body',(0,0,.9),(1.8,-4.85,1.36),74,508,784)
arm=rigs[0]
def choose(clip,frame):
 for block in [arm]+[k for k in bpy.data.shape_keys]:
  if not block.animation_data: continue
  anim=block.animation_data
  take=next((t for t in anim.nla_tracks if t.name==clip),None)
  if take is None:continue
  for track in anim.nla_tracks:track.mute=True
  anim.action=take.strips[0].action
 scene.frame_set(frame)
 log('pose',clip,arm.animation_data.action.name)
if 'Wings' in info['clips']:
 choose('Wings',31)
 capture('wings',(0,0,1.21),(-1.24,-8.05,1.89),67,812,465)
log('pass')
