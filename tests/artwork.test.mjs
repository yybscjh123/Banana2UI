import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { deflateSync, crc32 } from 'node:zlib'

// Synthetic fixtures include a one-pixel shift invisible to canvas-size checks.
function fixture(paint) {
  const n = 512
  function chunk(name, body) {
    const bytes = Buffer.concat([Buffer.from(name), body])
    const result = Buffer.alloc(bytes.length + 8)
    result.writeUInt32BE(body.length)
    bytes.copy(result, 4)
    result.writeUInt32BE(crc32(bytes), bytes.length + 4)
    return result
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(n)
  header.writeUInt32BE(n, 4)
  header.set([8, 6], 8)
  const pixels = Buffer.alloc(n * (n * 4 + 1))
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) pixels.writeUInt32BE(paint(x, y), y * (n * 4 + 1) + 1 + 4 * x)
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(pixels)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}
test('offline stack and mask checks distinguish exact match, drift and invalid inputs', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'banana-pixel-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = (name, paint) => {
    const path = join(dir, name + '.png')
    writeFileSync(path, fixture(paint))
    return path
  }
  const base = file('bg', () => 0xffffffff)
  const left = file('left', (x) => (x < 128 ? 255 : 0))
  const right = file('right', (x) => (x > 450 ? 255 : 0))
  const original = file('original', (x) => (x < 128 || x > 450 ? 255 : 0xffffffff))
  const shifted = file('shift', (x) => (x < 129 ? 255 : 0))
  const mask = file('mask', (x) => (x < 128 ? 0xffffffff : 255))
  const mock = join(dir, 'mock.mjs')
  writeFileSync(
    mock,
    `import {readFileSync} from 'node:fs'
    const parts=[{type:'image',mime_type:'image/png',data:readFileSync(process.env.FIXTURE).toString('base64')},
    {type:'image',mime_type:'image/svg+xml',data:Buffer.from('<svg><text>早市</text><image/><script>throw Error()</script></svg>').toString('base64')}]
    globalThis.fetch=async()=>Response.json({status:'completed',steps:[{type:'model_output',content:parts}]})`,
  )
  const run = (...args) =>
    JSON.parse(
      execFileSync(
        process.execPath,
        ['--import', mock, 'skills/product-ui-design/scripts/assets.mjs', ...args],
        {
          encoding: 'utf8',
          stdio: 'pipe',
          env: { ...process.env, GEMINI_API_KEY: 'mock', FIXTURE: base },
        },
      ),
    )
  assert.equal(run('stack', original, base, left, right).changed, 0)
  assert.deepEqual(run('stack', original, base, shifted, right).boundsOver10, [128, 0, 129, 512])
  const diff = run('diff', base, mask, original)
  assert.equal(diff.changed, 61 * 512)
  assert.equal(diff.changedInside, 128 * 512)
  const out = join(dir, 'export')
  assert.throws(
    () => run('preview', 'mask', out, 'auto', '2K', 'change', base, left),
    /opaque mask/,
  )
  assert.throws(
    () => run('preview', 'mask', out, 'auto', '2K', 'change', base, base),
    /protected pixels/,
  )
  assert.equal(
    run('preview', 'mask', out, 'auto', '2K', 'change', base, mask).body.input[1].annotations[0]
      .reference_type,
    'mask',
  )
  const svg = run('send', 'svg', out, '1:1', '2K', '早市')
  assert.equal(svg.svg.textTags, 1)
  assert.equal(svg.svg.imageTags, 1)
  assert.equal(existsSync(join(out, 'source.svg.txt')), true)
  assert.doesNotMatch(readFileSync(join(out, 'proof.html'), 'utf8'), /script|source\.svg/)
})
