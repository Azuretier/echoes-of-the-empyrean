"""Run from the repository root. Only the included asset is served."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from subprocess import run
import sys,json,os
target=Path(sys.argv[1]).resolve()
report=target/'inspect'
report.mkdir(exist_ok=True)
js=report/'check.js'
run(['node_modules/.bin/esbuild','tests/model/inspect.mjs','--bundle','--outfile='+str(js)],check=True)
with sync_playwright() as pw:
 flags=['--disable-dev-shm-usage']
 if os.environ.get('SOFTWARE'):flags+=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-watchdog']
 b=pw.chromium.launch(executable_path=os.environ.get('BROWSER','/usr/bin/chromium'),args=flags)
 p=b.new_page(viewport=dict(width=928,height=704))
 p.set_default_timeout(300000)
 errors=[]
 p.on('console',lambda m:print(m.type,m.text[:240],flush=True))
 p.on('pageerror',lambda e:errors.append(str(e)))
 def handle(route):
  path=route.request.url
  if path=='http://localhost/':
   route.fulfill(body='<body style="margin:0"><script src="check.js"></script></body>',content_type='text/html')
  elif path=='http://localhost/Lucia.glb':route.fulfill(path=target/'Lucia.glb',content_type='model/gltf-binary')
  elif path=='http://localhost/check.js':route.fulfill(path=js,content_type='text/javascript')
  else:route.abort()
 p.route('**/*',handle)
 p.goto('http://localhost/')
 details=p.evaluate('review()')
 assert details['bones']==59 and details['meshes']==34 and details['loopError']<1e-6
 assert len(details['shapes'])==3 and all('blinkEyes' in s for s in details['shapes'])
 (report/'result.json').write_text(json.dumps(details,indent=2))
 print('report',details,flush=True)
 for name,settings in [
   ('face',[0,.14,0]),('quarter',[0,1.2,.61]),('blink',[0,3.586,0]),('profile',[0,.7,1.52]),
   ('body',[0,1,-.17,.89,4.3]),('walk',[1,.25,.61,.89,4.3]),('run',[2,.46,-.8,.88,4.3]),
   ('flying',[3,1.42,-.17,1.1,7.32]),('wings',[4,.54,.05,1.14,8.42]),('happy',[5,1.2,-.12,1.59,.865])]:
  print(name,p.evaluate('s=>pose(s)',settings),flush=True)
  p.screenshot(path=report/(name+'.png'))
 assert not errors,errors
 b.close()
