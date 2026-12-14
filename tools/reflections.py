"""With npm run dev running, bake the sky and reflectors in the same renderer as the game."""
from playwright.sync_api import sync_playwright
import base64,pathlib,shutil
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which("chromium"),args=["--enable-unsafe-swiftshader"])
    page=browser.new_page()
    page.on('pageerror', lambda e:print(e))
    page.goto("http://127.0.0.1:5173/tools/reflections.html")
    page.wait_for_function("!!window.bake",timeout=180000)
    data=page.evaluate('window.bake')
    browser.close()
    assert (data['width'],data['height'])==(384,512), (data['width'],data['height'])
    out=pathlib.Path(__file__).resolve().parent.parent/'src'/'art'/'sky.pmrem'
    out.write_bytes(base64.b64decode(data['data']))
    print(out,out.stat().st_size)
