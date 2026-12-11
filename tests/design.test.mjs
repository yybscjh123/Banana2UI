import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  readFileSync,
  writeFileSync,
  cpSync,
  copyFileSync,
  mkdtempSync,
  rmSync,
  existsSync,
} from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { requestBody, interact } from '../skills/product-ui-design/scripts/gemini.mjs'
import { checkLayers } from '../skills/product-ui-design/scripts/pixels.mjs'
const script = 'skills/product-ui-design/scripts/'
const call = (tool, ...args) =>
  execFileSync(process.execPath, [script + tool + '.mjs', ...args], {
    stdio: 'pipe',
    encoding: 'utf8',
    env: { ...process.env, GEMINI_API_KEY: '' },
  })
function round(t) {
  const home = mkdtempSync(join(tmpdir(), 'b2-round-'))
  t.after(() => rmSync(home, { recursive: true, force: true }))
  const d = join(home, 'design-drafts', 'one')
  cpSync('examples/market', d, {
    recursive: true,
    filter: (s) => !s.includes('review.') && !s.endsWith('decision.json'),
  })
  const file = (n) => join(d, n)
  const json = (n) => JSON.parse(readFileSync(file(n)))
  const cmd = (op, ...args) => call('workflow', op, d, ...args)
  cmd('plan', 'shop')
  const plan = json('exploration.json'),
    spec = json('brief.json')
  return { home, d, file, cmd, plan, spec }
}
function fill(r) {
  const { file, plan, spec } = r
  for (const [i, x] of plan.candidates.entries()) {
    const a = spec.directions[Math.floor(i / 2)]
    Object.assign(x, {
      ...a,
      name: a.name + i,
      family: a.name,
      structure: [
        { layout: 'grid', lead: 'image', path: 'browse' },
        { layout: 'list', lead: 'product', path: 'filter' },
        { layout: 'detail', lead: 'price', path: 'select' },
      ][Math.floor(i / 2)],
      evidence: 'price and quantity comparison',
      fit: i % 2 ? 2 : 5,
    })
  }
  writeFileSync(file('exploration.json'), JSON.stringify(plan))
  writeFileSync(file('DESIGN.md'), 'Shop from a shared list with prices and pickup window.')
}
test('six cards yield three viable choices, context remains private, evidence is required', (t) => {
  const r = round(t),
    { file, cmd, plan } = r
  assert.equal(plan.candidates.length, 6)
  assert.notEqual(plan.candidates[4].cue, plan.candidates[5].cue)
  assert.throws(() => cmd('shortlist'))
  fill(r)
  const { directions, alternates } = JSON.parse(cmd('shortlist'))
  assert.deepEqual(
    directions.map((d) => d.id),
    ['A', 'B', 'C'],
  )
  assert.equal(alternates.length, 3)
  assert.doesNotMatch(cmd('prompts'), /price and quantity comparison/)
  assert.throws(() => cmd('present'))
  for (const id of 'ABC') cmd('check', id, 'wechat', 'Checked ' + id)
  copyFileSync(file('C-wechat.png'), file('A-wechat.png'))
  assert.throws(() => cmd('present'), /changed evidence/)
})
test('selection, scoped recall and two-pass proof survive independent processes', (t) => {
  const r = round(t),
    { file, cmd, home } = r
  fill(r)
  cmd('shortlist')
  for (const id of 'ABC') cmd('check', id, 'wechat', 'Checked ' + id)
  cmd('present')
  assert.throws(() => cmd('check', 'pass1', 'wechat', 'early'))
  cmd('approve', 'B', 'use A art in B')
  assert.throws(() => cmd('shortlist'))
  assert.throws(() => cmd('finish'))
  for (const stage of ['pass1', 'pass2']) {
    copyFileSync(file('B-wechat.png'), file(stage + '-wechat.png'))
    cmd('check', stage, 'wechat', 'checked navigation')
  }
  assert.deepEqual(JSON.parse(cmd('finish')).unchanged, ['wechat'])
  copyFileSync(file('A-wechat.png'), file('pass1-wechat.png'))
  assert.throws(() => cmd('finish'), /changed evidence/)
  for (const [folder, count] of [
    ['design-drafts', 1],
    ['unrelated', 0],
  ]) {
    const d = join(home, folder, 'two')
    call('workflow', 'init', d, 'web')
    const history = JSON.parse(call('workflow', 'history', d))
    assert.equal(history.length, count)
    if (count) assert.equal(history[0].feedback, 'use A art in B')
  }
})
test('no three viable structures cannot be dressed up as a shortlist', (t) => {
  const r = round(t)
  fill(r)
  for (const c of r.plan.candidates) {
    c.layout = 'Same'
    c.interaction = 'Same'
  }
  writeFileSync(r.file('exploration.json'), JSON.stringify(r.plan))
  assert.throws(() => r.cmd('shortlist'), /No viable trio/)
})
test('different copy with one changed structural axis fails, legacy plans remain readable', (t) => {
  const r = round(t)
  fill(r)
  const save = () => writeFileSync(r.file('exploration.json'), JSON.stringify(r.plan))
  const [a, , b] = r.plan.candidates
  b.structure = { ...a.structure, lead: 'price' }
  save()
  assert.throws(() => r.cmd('shortlist'), /No viable trio/)
  b.structure.layout = 'the same grid with a new name'
  save()
  assert.throws(() => r.cmd('shortlist'), /structure value/)
  delete r.plan.version
  for (const c of r.plan.candidates) delete c.structure
  save()
  assert.equal(JSON.parse(r.cmd('shortlist')).directions.length, 3)
})
test('native transparency and layer contracts preserve image order, MIME and size', async (t) => {
  const input = {
    description: 'leaf and basket',
    size: '2K',
    refs: ['data:image/jpeg;base64,YQ==', 'data:image/png;base64,Yg=='],
  }
  for (const mode of ['asset', 'cutout', 'edit', 'layers']) {
    const b = requestBody(mode, input, '4:3')
    assert.equal(b.model, 'gemini-nano-banana-3')
    assert.equal(b.store, false)
    assert.equal(b.response_format.background, mode === 'layers' ? undefined : 'transparent')
    assert.equal(b.response_format.mime_type, 'image/png')
    assert.equal(b.response_format.image_size, '2K')
    assert.equal(b.input[0].mime_type, 'image/jpeg')
    assert.equal(b.input[1].mime_type, 'image/png')
  }
  let parts = ['YQ==', 'Yg==', 'Yw==']
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      steps: parts.map((data) => ({ type: 'model_output', content: [{ type: 'image', data }] })),
    }),
  )
  const urls = await interact('test', 'layers', input, '1:1')
  assert.deepEqual(
    urls.map((u) => u.split(',')[1]),
    parts,
  )
  parts.pop()
  await assert.rejects(() => interact('test', 'layers', input, '1:1'))
  await assert.rejects(() => interact('test', 'asset', input, '1:1'))
})
test('no false alpha, missing subject, mismatched canvas or transparent base passes', () => {
  const layer = {
    type: 'png',
    bounds: [2, 2, 250, 250],
    width: 256,
    height: 256,
    empty: 2048,
    minAlpha: 0,
  }
  const base = { ...layer, empty: 0, minAlpha: 255 }
  checkLayers([base, layer, layer], true)
  for (const bad of [
    base,
    { ...layer, bounds: null },
    { ...layer, empty: 1 },
    { ...layer, type: 'jpeg' },
  ])
    assert.throws(() => checkLayers([bad]))
  assert.throws(() => checkLayers([layer, layer, layer], true))
  assert.throws(() => checkLayers([base, layer, { ...layer, width: 200 }], true))
})
test('preview redacts pixels, never sends or writes, and requires cutout source', (t) => {
  const { file } = round(t),
    out = file('new')
  const args = ['preview', 'cutout', out, '1:1', '1K', 'only the red tomato']
  assert.throws(() => call('assets', ...args))
  const req = JSON.parse(call('assets', ...args, file('A-wechat.png')))
  assert.equal(req.requests, 1)
  assert.equal(req.body.input[0].data, '[local reference omitted]')
  assert.equal(existsSync(out), false)
})

import { artifact, generateWithAgy } from '../skills/product-ui-design/scripts/agy.mjs'
import { mkdirSync, symlinkSync } from 'node:fs'
test('agy ignores claimed paths, rejects nested calls, ambiguous outputs and success with 429', (t) => {
  const { d } = round(t)
  const response = {
    conversation_id: 'c25aa784-4634-4938-adc1-f25e254febb7',
    status: 'SUCCESS',
    response: 'read /tmp/outside.jpg',
  }
  assert.throws(() => artifact({ ...response, response: 'HTTP 429 RESOURCE_EXHAUSTED' }, d), /429/)
  assert.throws(() => artifact({ ...response, conversation_id: '../../outside' }, d))
  const sub = join(d, response.conversation_id)
  mkdirSync(sub)
  symlinkSync(join(d, 'A-wechat.png'), join(sub, 'fake.png'))
  assert.throws(() => artifact(response, d))
  rmSync(join(sub, 'fake.png'))
  copyFileSync(join(d, 'A-wechat.png'), join(sub, 'one.png'))
  assert.equal(artifact(response, d), join(sub, 'one.png'))
  copyFileSync(join(d, 'B-wechat.png'), join(sub, 'two.jpg'))
  assert.throws(() => artifact(response, d))
  const prev = process.env.BANANA2UI_AGY_CHILD
  try {
    process.env.BANANA2UI_AGY_CHILD = '1'
    assert.throws(() => generateWithAgy('no request'), /Nested/)
  } finally {
    if (prev === undefined) delete process.env.BANANA2UI_AGY_CHILD
    else process.env.BANANA2UI_AGY_CHILD = prev
  }
})

test('scene roles, mask polarity contract and SVG routing stay independent', async (t) => {
  const refs = ['YQ==', 'Yg==', 'Yw=='].map((x) => 'data:image/png;base64,' + x)
  const input = { description: '保留标题「早市」', size: '2K', refs }
  const scene = requestBody('scene', input, '21:9')
  assert.deepEqual(
    scene.input.slice(0, 3).map((p) => p.data),
    ['YQ==', 'Yg==', 'Yw=='],
  )
  assert.match(scene.input.at(-1).text, /Image 1.*image 2.*image 3/)
  assert.equal(scene.response_format.background, undefined)
  const mask = requestBody('mask', { ...input, refs: refs.slice(0, 2) }, 'auto')
  assert.deepEqual(
    mask.input.slice(0, 2).map((p) => p.annotations[0].reference_type),
    ['base_image', 'mask'],
  )
  assert.equal(mask.response_format.aspect_ratio, undefined)
  const svg = requestBody('svg', { ...input, refs: [] })
  assert.equal(svg.generation_config.image_config.task, 'svg_layering')
  assert.equal(svg.response_format.mime_type, undefined)
  assert.equal(svg.tools, undefined)
  let status = 'completed'
  const parts = ['image/png', 'image/svg+xml'].map((mime_type) => ({
    type: 'image',
    mime_type,
    data: 'YQ==',
  }))
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ status, steps: [{ type: 'model_output', content: parts }] }),
  )
  assert.match((await interact('test', 'svg', input))[0], /^data:image\/svg\+xml/)
  status = 'failed'
  await assert.rejects(interact('test', 'svg', input), /Incomplete/)
  status = 'completed'
  parts.pop()
  await assert.rejects(interact('test', 'svg', input), /SVG/)
})
