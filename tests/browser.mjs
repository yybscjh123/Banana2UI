// Optional integration test. Install Playwright separately or point PLAYWRIGHT_MODULE at its ESM entry.
import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const port = String(20000 + Math.floor(Math.random() * 20000))
const server = spawn(process.execPath, ['server.mjs'], {
  env: { ...process.env, PORT: port, GEMINI_API_KEY: '' },
})
const dir = mkdtempSync(join(tmpdir(), 'b2ui-browser-'))
let browser
try {
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => {
      throw Error('Server failed')
    }),
  ])
  const root = 'http://127.0.0.1:' + port
  assert.equal((await fetch(root + '/.env')).status, 404)
  assert.equal((await fetch(root + '/api/gemini', { method: 'POST', body: '{}' })).status, 403)
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(10000)
  const issues = []
  page.on('pageerror', (e) => issues.push(e.message))
  await page.goto(root)
  await page.waitForSelector('#board .picked')
  await page.fill('#field-x', '63')
  await page.press('#field-x', 'Tab')
  await page.click('[data-tab=diff]')
  await page.waitForFunction(() => document.querySelector('#status').textContent.includes('%'))
  assert.doesNotMatch(await page.innerText('#status'), / 0\.000%/)
  await page.click('#refine')
  await page.waitForFunction(() => document.querySelector('#status').textContent.includes('→'))
  assert.match(await page.innerText('#status'), /→ 0\.000%/)
  await page.click('[data-tab=code]')
  for (const target of ['react', 'vue', 'wechat', 'html']) {
    await page.selectOption('#quick', target)
    const downloaded = page.waitForEvent('download')
    await page.click('#export')
    const dest = join(dir, target + '.zip')
    await (await downloaded).saveAs(dest)
    execFileSync('unzip', ['-t', dest])
  }
  await page.setInputFiles('#file', 'examples/market/A-wechat.png')
  await page.waitForFunction(() => document.querySelector('#dims').textContent.includes('390'))
  await page.click('#analyze')
  await page.click('#go')
  await page.waitForFunction(() =>
    document.querySelector('#error').textContent.includes('GEMINI_API_KEY'),
  )
  await page.keyboard.press('Escape')
  for (const w of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width: w, height: 844 })
    await wait(80)
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'Horizontal overflow ' + w,
    )
  }
  for (const file of ['review.html', 'market.html']) {
    await page.goto(root + '/' + file)
    await page.waitForFunction(
      () => [...document.images].length === 3 && [...document.images].every((i) => i.naturalWidth > 0),
    )
    await page.keyboard.press('2')
    assert.equal(await page.locator('article').count(), 1)
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('article').count(), 3)
  }
  assert.deepEqual(issues, [])
  console.log('PASS · imports, crop, correction, exports, server boundaries, review boards, 4 widths')
} finally {
  await browser?.close()
  server.kill()
  rmSync(dir, { recursive: true, force: true })
}
