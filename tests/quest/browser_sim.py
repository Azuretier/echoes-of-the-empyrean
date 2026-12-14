"""Run simulation-only browser regressions with real storage, no renderer."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

def main():
    here=Path(__file__).resolve().parent
    output=[]
    errors=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'],headless=True,timeout=120000)
        context=browser.new_context(viewport={'width':240,'height':180})
        p=context.new_page()
        p.set_default_timeout(120000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
        p.route('**/sim-qa',lambda r:r.fulfill(status=200,content_type='text/html',body='<html><head><link rel="icon" href="data:,"></head><body></body></html>'))
        p.route('**/pilot.mjs',lambda r:r.fulfill(status=200,content_type='text/javascript',body=(here/'pilot.mjs').read_text()))
        p.goto('http://127.0.0.1:5173/sim-qa')
        for route in [[2,4,3],[3,2,4]]:
            for load in [False,True]:
                result=p.evaluate("""async ([route,load])=>{
                  const { Game, SAVE_KEY } = await import('/src/sim/index.ts')
                  const { makePilot } = await import('/pilot.mjs')
                  const g = new Game()
                  if (load) {
                    if(!g.load() || g.stones!==1) throw Error('real storage did not resume')
                  } else g.restart()
                  const pilot=makePilot({defend:true,route})
                  const counts={}
                  let attempts=0
                  for(let i=0;i<30*1100;i++) {
                    g.tick(1/30,pilot(g))
                    for (const e of g.events) counts[e.type]=(counts[e.type]||0)+1
                    if(g.state==='dead' && attempts++<3)g.retry()
                    if((!load && g.stones===1) || (load && g.state==='ending'))break
                  }
                  const result={route,load,state:g.state,progress:g.summary(),level:g.player.level,defeated:g.journey.defeated.size,rings:g.journey.rings,road:g.journey.road,counts,storageBytes:localStorage.getItem(SAVE_KEY)?.length}
                  if ((!load && g.stones!==1) || (load && (g.state!=='ending' || !g.summary()?.cleared || g.journey.defeated.size!==23))) throw Error(JSON.stringify(result))
                  return result
                }""",[route,load])
                output.append(result)
                p.reload()
        report={'engine':'Chromium '+browser.version,'method':'Vite modules + direct keyboard/mouse control objects, no renderer. Real localStorage and a page reload after the first stone.', 'errors':errors, 'legs':output}
        browser.close()
    (here/'browser_sim.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
    print(json.dumps(report,ensure_ascii=False))
    assert not errors

if __name__=='__main__':main()
