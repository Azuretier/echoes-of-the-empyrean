// Start npm run preview, then run this script with playwright-core and Chrome installed.
// An optional URL lets the same check exercise a deployed build without dev hooks.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const url = process.argv[2] || 'http://127.0.0.1:3000/'
async function run() {
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || 'chrome',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  })
  try {
    const context = await browser.newContext({ viewport: { width: 900, height: 560 } })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.setDefaultTimeout(90000)
    await page.addInitScript(() => {
      localStorage.setItem('echoes.empyrean.settings.v1', JSON.stringify({quality:'low', muted:true}))
    })
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    const mode = name => page.waitForFunction(m => document.body.dataset.mode === m, name, {timeout:30000})
    const lock = () => page.waitForFunction(() => document.pointerLockElement === document.querySelector('#game'), null, {timeout: 15000})
    const cursor = () => page.locator('#game').evaluate(el => getComputedStyle(el).cursor)
    const key = name => page.keyboard.press(name)
    const click = name => page.locator('[data-cmd="' + name + '"]').first().click()
    const heading = () => page.evaluate(() => parseFloat(document.querySelector('#north0').style.left))
    const turn = async (x, y) => {
      const before = await heading()
      await page.mouse.move(x, y)
      await page.waitForFunction(prev => Math.abs(parseFloat(document.querySelector('#north0').style.left) - prev) > 1,
        before, {timeout: 15000})
    }
    await page.waitForSelector('#boot', {state:'hidden'})
    await key('Enter')
    await mode('viewer')
    await key('Enter')
    await mode('game')
    await lock()
    console.log('Started with pointer lock')

    // Model the browser taking the pointer back before it delivers an Esc key.
    await page.evaluate(() => document.exitPointerLock())
    await mode('pause')
    await page.mouse.move(380, 260)
    assert.equal(await cursor(), 'default')
    // One browser refusal must not disable subsequent attempts.
    await page.evaluate(() => {
      const canvas = document.querySelector('#game')
      canvas.requestPointerLock = () => {
        document.dispatchEvent(new Event('pointerlockerror'))
        return Promise.reject(new DOMException('Temporary rejection', 'NotAllowedError'))
      }
    })
    await page.waitForTimeout(150)
    await key('Escape')
    await mode('game')
    await page.waitForFunction(() => !!document.querySelector('#north0')?.style.left)
    console.log('After Esc resume', await cursor(), 'heading', await heading())
    assert.equal(await cursor(), 'none')
    await turn(448, 272)
    await page.mouse.click(448, 272)
    await turn(505, 285)
    await page.evaluate(() => { delete document.querySelector('#game').requestPointerLock })
    await page.mouse.click(505, 285)
    await lock()
    console.log('Mouse moved during refusal and re-locked on click')

    await key('Escape')
    await mode('pause')
    await click('back')
    await mode('game')
    await lock()
    for (const [code, screen] of [['i','inventory'], ['p','photo'], ['n','chart'], ['c','viewer']]) {
      await key(code)
      await mode(screen)
      await key(code)
      await mode('game')
      await lock()
    }
    console.log('Esc and overlays restored camera control')
    // Playwright otherwise keeps every tab focused when running headless.
    const session = await context.newCDPSession(page)
    await session.send('Emulation.setFocusEmulationEnabled', { enabled: false })
    const other = await context.newPage()
    await other.goto('data:text/html,other')
    await other.bringToFront()
    await other.mouse.click(25, 25)
    console.log('Background state', await page.evaluate(() => [document.hasFocus(), document.body.dataset.mode]))
    await page.bringToFront()
    await mode('pause')
    await page.evaluate(() => {
      document.querySelector('#game').requestPointerLock = () => Promise.reject(new DOMException('Denied', 'NotAllowedError'))
    })
    await key('Enter')
    await mode('game')
    await page.evaluate(() => { delete document.querySelector('#game').requestPointerLock })
    await key('w')
    await lock()
    console.log('Tab switch and movement key recovered pointer lock')

    await key('Escape')
    await mode('pause')
    await click('settings')
    await click('setting:autoLock:0')
    await key('Escape')
    await mode('pause')
    await click('back')
    await mode('game')
    await page.waitForFunction(() => !!document.querySelector('#north0')?.style.left)
    assert.equal(await page.evaluate(() => !!document.pointerLockElement), false)
    const stationary = await heading()
    await page.mouse.move(370, 310)
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    assert(Math.abs(await heading()-stationary) < .5)
    await page.mouse.down({button:'middle'})
    await turn(420, 310)
    await page.mouse.up({button:'middle'})
    assert.notEqual(await cursor(), 'none')
    assert.deepEqual(errors, [])
    console.log('Manual middle drag preserved')
  } finally {
    await browser.close()
  }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
