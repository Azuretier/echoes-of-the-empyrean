from playwright.sync_api import sync_playwright
import os,json,time,sys
from pathlib import Path
start=time.monotonic()
def log(*items): print(round(time.monotonic()-start,1),*items,flush=True)
out=Path(sys.argv[1] if len(sys.argv)>1 else 'draft')
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--disable-gpu-watchdog'])
 p=b.new_page(viewport={'width':1280,'height':720},accept_downloads=True)
 p.set_default_timeout(300000)
 p.on('console',lambda msg:log(msg.type,msg.text[:2900]))
 p.on('pageerror',lambda e:log('error',e,e.stack))
 p.goto('http://localhost:5173/tools/model.html')
 p.wait_for_function('!!window.model')
 log('export')
 p.click('#build')
 p.wait_for_function('!document.querySelector("#build").disabled||!document.querySelector("#download").hidden')
 log('status',p.locator('#status').inner_text())
 assert p.locator('#download').is_visible()
 with p.expect_download() as job:p.click('#download')
 job.value.save_as(out/'Lucia.glb')
 log('file saved')
 b.close()
