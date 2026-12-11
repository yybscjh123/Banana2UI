import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  cpSync,
  writeFileSync,
  readFileSync,
  mkdtempSync,
  rmSync,
  unlinkSync,
  copyFileSync,
  existsSync,
  appendFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { requestBody, interact } from '../skills/product-ui-design/scripts/gemini.mjs'
import { difference, layer, offset, segment, fromVision } from '../studio/core.js'
import { filesFor, zip } from '../studio/export.js'
const tool = 'skills/product-ui-design/scripts/workflow.mjs'
function project(t) {
  const d = mkdtempSync(join(tmpdir(), 'b2-test-'))
  t.after(() => rmSync(d, { recursive: true, force: true }))
  cpSync('examples/market', d, {
    recursive: true,
    filter: (s) => !s.endsWith('decision.json') && !s.includes('review.'),
  })
  const cmd = (op, ...args) =>
    execFileSync(process.execPath, [tool, op, d, ...args], { encoding: 'utf8', stdio: 'pipe' })
  return { d, cmd, file: (n) => join(d, n) }
}
test('board preview does not approve, explicit selection survives and refuses overwrite', (t) => {
  const { cmd, file } = project(t)
  assert.match(cmd('status'), /draft/)
  assert.throws(() => cmd('approve', 'A', 'before review'))
  cmd('board')
  assert.match(cmd('status'), /awaiting-choice/)
  assert.equal(existsSync(file('decision.json')), false)
  assert.throws(() => cmd('approve', 'B', ''))
  cmd('approve', 'B', 'B 的布局，保留 A 的食材图')
  assert.match(cmd('status'), /approved B/)
  assert.throws(() => cmd('approve', 'C', 'overwrite'))
  assert.throws(() => cmd('render', 'gemini'))
  appendFileSync(file('review.html'), 'x')
  assert.throws(() => cmd('status'))
})
test('default render prepares native jobs and preserves existing images', (t) => {
  const { cmd, file } = project(t)
  unlinkSync(file('B-wechat.png'))
  const before = readFileSync(file('A-wechat.png'))
  const jobList = JSON.parse(cmd('render'))
  assert.equal(jobList.provider, 'codex')
  assert.equal(jobList.state, 'awaiting-native-images')
  assert.deepEqual(
    jobList.existing,
    ['A', 'C'].map((id) => file(id + '-wechat.png')),
  )
  assert.deepEqual(
    jobList.jobs.map(({ direction, platform, output }) => [direction, platform, output]),
    [['B', 'wechat', file('B-wechat.png')]],
  )
  assert.match(jobList.jobs[0].prompt, /青禾菜场/)
  assert.equal(existsSync(file('B-wechat.png')), false)
  assert.equal(existsSync(file('review.json')), false)
  assert.deepEqual(readFileSync(file('A-wechat.png')), before)
  assert.deepEqual(JSON.parse(cmd('render', 'codex', 'B', 'wechat')).jobs, jobList.jobs)
  assert.throws(() => cmd('render', 'codex', 'B', 'web'), /Invalid platform/)
  copyFileSync('examples/market/B-wechat.png', file('B-wechat.png'))
  assert.equal(JSON.parse(cmd('render')).state, 'images-present')
  cmd('present')
  cmd('approve', 'B', 'B with the aligned comparison rows')
  assert.throws(() => cmd('render'), /already locked/)
})
test('stale and duplicate images cannot be approved', (t) => {
  const { cmd, file } = project(t)
  cmd('board')
  appendFileSync(file('review.html'), 'change')
  assert.throws(() => cmd('approve', 'A', 'chosen'))
  cmd('board')
  const s = JSON.parse(readFileSync(file('brief.json')))
  s.title = 'Modified'
  writeFileSync(file('brief.json'), JSON.stringify(s))
  assert.throws(() => cmd('approve', 'A', 'chosen'))
  copyFileSync(file('A-wechat.png'), file('C-wechat.png'))
  assert.throws(() => cmd('board'))
})
test('one choice covers both platforms and handles JPEG, embedded script text stays inert', (t) => {
  const { cmd, file } = project(t)
  for (const n of ['A-web.jpg', 'B-web.png', 'C-web.jpg'])
    copyFileSync('examples/nami/' + n, file(n))
  const s = JSON.parse(readFileSync(file('brief.json')))
  s.target = 'both'
  s.title = '</script><script>alert(1)</script>'
  writeFileSync(file('brief.json'), JSON.stringify(s))
  cmd('board')
  assert.ok(!readFileSync(file('review.html'), 'utf8').includes(s.title))
  cmd('approve', 'A', '选 A')
  assert.deepEqual(JSON.parse(readFileSync(file('decision.json'))).files, [
    'A-web.jpg',
    'A-wechat.png',
  ])
})
test('App rounds keep previews, selection and finish evidence for each requested platform', (t) => {
  const { cmd, file } = project(t)
  const init = (name, target) =>
    execFileSync(process.execPath, [tool, 'init', file(name), target], { stdio: 'pipe' })
  init('app-draft', 'app')
  assert.equal(JSON.parse(readFileSync(file('app-draft/brief.json'))).target, 'app')
  assert.throws(() => init('invalid', 'web,app,web'), /distinct platforms/)
  assert.equal(existsSync(file('invalid')), false)

  const spec = JSON.parse(readFileSync(file('brief.json')))
  const selectPlatforms = (target) => {
    spec.target = target
    writeFileSync(file('brief.json'), JSON.stringify(spec))
  }
  selectPlatforms('app')
  assert.match(cmd('prompts'), /Mobile app screen/)
  assert.throws(() => cmd('present'), /A-app/)

  for (const id of 'ABC') copyFileSync(file(id + '-wechat.png'), file(id + '-app.png'))
  for (const name of ['A-web.jpg', 'B-web.png', 'C-web.jpg'])
    copyFileSync('examples/nami/' + name, file(name))

  for (const [target, platforms] of [
    ['app', ['app']],
    ['app,web', ['app', 'web']],
    ['all', ['web', 'wechat', 'app']],
  ]) {
    selectPlatforms(target)
    const { options } = JSON.parse(cmd('present'))
    for (const option of options) assert.deepEqual(Object.keys(option.previews), platforms)
    assert.equal(options[0].previews.app, file('A-app.png'))
  }

  cmd('board')
  cmd('approve', 'B', '三端沿用 B 的任务顺序')
  assert.deepEqual(
    JSON.parse(cmd('context')).references,
    ['web', 'wechat', 'app'].map((target) => file('B-' + target + '.png')),
  )
  for (const target of ['web', 'wechat', 'app'])
    for (const stage of ['pass1', 'pass2']) {
      copyFileSync(file('B-' + target + '.png'), file(stage + '-' + target + '.png'))
      cmd('check', stage, target, 'Checked primary path')
    }
  const { passes } = JSON.parse(cmd('finish'))
  assert.equal(passes.length, 6)
  assert.deepEqual(
    passes.filter((pass) => pass.platform === 'app').map((pass) => pass.stage),
    ['pass1', 'pass2'],
  )
})
test('reject recolors on the same layout and interaction', (t) => {
  const { cmd, file } = project(t)
  const s = JSON.parse(readFileSync(file('brief.json')))
  s.directions[1] = { ...s.directions[0], id: 'B', name: 'Different', visual: 'blue' }
  writeFileSync(file('brief.json'), JSON.stringify(s))
  assert.throws(() => cmd('board'))
})
test('Google request contracts and multi-image response with a test double', async (t) => {
  const body = requestBody('generate', 'demo')
  assert.equal(body.model, 'gemini-nano-banana-3')
  assert.equal(body.store, false)
  const input = 'data:image/png;base64,YQ=='
  assert.equal(requestBody('analyze', input).response_format.mime_type, 'application/json')
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(new URL(url).hostname, 'generativelanguage.googleapis.com')
    assert.equal(options.headers['Api-Revision'], '2026-05-20')
    assert.equal(JSON.parse(options.body).input[0].data, 'YQ==')
    return Response.json({
      steps: [
        {
          type: 'model_output',
          content: [
            { type: 'image', data: 'YQ==' },
            { type: 'image', data: 'Yg==' },
          ],
        },
      ],
    })
  })
  assert.equal((await interact('mock', 'split', input, '1:1')).length, 2)
  await assert.rejects(() => interact('', 'generate', 'demo'))
})
test('normalized bounds, explicit editable text and safe code generation', async () => {
  const doc = fromVision(
    {
      background: '#ffaa00',
      layers: [
        {
          box: [100, 100, 300, 600],
          kind: 'text',
          text: '</template>{{alert(1)}}',
          size: 25,
          color: 'red;background:url(x)',
        },
      ],
    },
    1000,
    500,
  )
  assert.equal(doc.layers[0].y, 50)
  assert.equal(doc.layers[0].size, 25)
  assert.equal(doc.layers[0].color, '#192521')
  for (const target of ['react', 'vue', 'html', 'wechat']) {
    const f = filesFor(doc, target)
    assert.ok(!Object.values(f).join('').includes('</template>{{alert'))
    assert.equal(JSON.parse(f['tokens.json']).width, 1000)
    const bytes = new Uint8Array(await zip(f).arrayBuffer())
    assert.deepEqual([...bytes.slice(0, 4)], [80, 75, 3, 4])
  }
})
test('local segmentation finds separate fields and a measured alignment correction', () => {
  const W = 100,
    H = 50
  const a = new Uint8ClampedArray(W * H * 4),
    b = a.slice()
  for (let y = 10; y < 20; y++)
    for (let x = 10; x < 30; x++) {
      a[(y * W + x) * 4] = 255
      b[(y * W + x + 4) * 4] = 255
      a[(y * W + x + 40) * 4] = 255
      b[(y * W + x + 40) * 4] = 255
    }
  assert.equal(segment({ data: a, width: W, height: H }).rects.length, 2)
  const l = layer({ x: 14, y: 10, w: 20, h: 10 }, W, H)
  assert.deepEqual(offset(a, b, W, H, l), [-4, 0])
  assert.ok(difference(a, b).error > 0)
  assert.equal(difference(a, a).error, 0)
})
test('refinement cannot run before approval and keeps image MIME and selection constraints', (t) => {
  const { cmd } = project(t)
  cmd('board')
  assert.throws(() => cmd('refine', 'wechat', 'move button'), /recorded user choice/)
  const req = requestBody(
    'refine',
    { src: 'data:image/jpeg;base64,YQ==', feedback: 'keep A', change: 'move button' },
    '9:16',
  )
  assert.equal(req.input[0].mime_type, 'image/jpeg')
  assert.equal(req.input[0].data, 'YQ==')
  assert.match(req.input[1].text, /keep A/)
  assert.match(req.input[1].text, /move button/)
})
test('chat-only handoff works across processes without the HTML board or Studio', (t) => {
  const { cmd, file } = project(t)
  const first = JSON.parse(cmd('present'))
  assert.equal(first.state, 'awaiting-choice')
  assert.deepEqual(
    first.options.map((o) => o.previews.wechat),
    ['A', 'B', 'C'].map((id) => file(id + '-wechat.png')),
  )
  assert.equal(existsSync(file('review.html')), false)
  assert.deepEqual(JSON.parse(cmd('context')), first)
  cmd('approve', 'C', '保留 C 的信息排序，按钮用 B 的颜色')
  const context = JSON.parse(cmd('context'))
  assert.equal(context.state, 'approved')
  assert.deepEqual(context.references, [file('C-wechat.png')])
  assert.match(context.feedback, /B 的颜色/)
  writeFileSync(file('C-wechat.png'), 'different')
  assert.throws(() => cmd('context'))
})
