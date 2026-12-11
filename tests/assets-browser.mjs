import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { measure } from '../skills/product-ui-design/scripts/pixels.mjs'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dir = mkdtempSync(join(tmpdir(), 'b2-asset-'))
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
const run = (...args) =>
  execFileSync(process.execPath, ['skills/product-ui-design/scripts/assets.mjs', ...args], {
    encoding: 'utf8',
    stdio: 'pipe',
  })
try {
  const file = 'examples/produce/tomato.png'
  const result = JSON.parse(run('import', join(dir, 'fruit'), file))
  assert.ok(result.images[0].empty > 0 && !result.images[0].touchesEdge)
  assert.throws(() => run('verify', 'examples/market/A-wechat.png'), /transparency/)
  assert.throws(() => run('import', join(dir, 'fruit'), file))
  const same = measure([file, file])
  assert.equal(same.pairs[0].edgeSimilarity, 1)
  const page = await browser.newPage()
  await page.goto(new URL('../examples/produce/index.html', import.meta.url).href)
  const probe = readFileSync('skills/product-ui-design/scripts/probe.js', 'utf8')
  for (const width of [1200, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 840 })
    const report = await page.evaluate(probe)
    assert.equal(report.overflow, 0)
    assert.deepEqual(report.warnings, [])
  }
  await page.getByLabel('松绿').click()
  assert.equal(
    await page.locator('figure').evaluate((el) => getComputedStyle(el).backgroundColor),
    'rgb(23, 61, 47)',
  )
  await page.getByLabel('增加一份').click()
  await page.click('#add')
  assert.match(await page.innerText('#status'), /7.60/)
  await page.setContent(
    '<button style="background:rgb(255,255,255);color:rgb(220,220,220)">test</button><img src="data:,">',
  )
  const report = await page.evaluate(probe)
  assert.ok(report.warnings.some((x) => x.issue.includes('contrast')))
  assert.ok(report.warnings.some((x) => x.issue.includes('alt')))
  await page.setContent(`
    <body style="background:white">
      <div style="background:rgba(0,0,0,.1)">
        <p id="faint" style="color:rgba(0,0,0,.25)">Faint</p>
      </div>
      <p id="layered" style="background:linear-gradient(white,gray)">Needs review</p>
      <button style="width:90px;height:50px" id="covered">Covered</button>
      <div style="position:absolute;inset:0;background:transparent"></div>
    </body>
  `)
  const composite = await page.evaluate(probe)
  assert.ok(composite.warnings.some((x) => x.id === 'faint' && x.issue.includes('contrast')))
  assert.ok(composite.warnings.some((x) => x.id === 'covered' && x.issue.includes('covered')))
  assert.equal(composite.contrast.needsReview, 1)
  assert.ok(!composite.warnings.some((x) => x.id === 'layered' && x.issue.includes('contrast')))
  console.log(
    'Asset import, rejection, edge comparison, responsive demo, interaction and probe passed.',
  )
} finally {
  await browser.close()
  rmSync(dir, { recursive: true, force: true })
}
