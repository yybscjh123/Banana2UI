#!/usr/bin/env node
import { mkdirSync, writeFileSync, existsSync, renameSync, mkdtempSync, rmSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { browser, measure, checkLayers, picture } from './pixels.mjs'
import { generateWithAgy } from './agy.mjs'
import { interact, requestBody } from './gemini.mjs'

const usage =
  'assets.mjs agy NEW_DIR "description" | inspect IMAGE... | verify PNG | import NEW_DIR PNG | [preview|send] asset|cutout|edit|layers NEW_DIR RATIO 1K|2K "description" [source.png] [style.jpg]'
const assert = (ok, msg = usage) => {
  if (!ok) throw Error(msg)
}
const print = (value) => console.log(JSON.stringify(value, null, 2))
function proof(rows, layers) {
  const tags = rows.map(
    (r) => '<img src="' + r.file + '" width="' + r.width + '" height="' + r.height + '" alt="">',
  )
  const stack = layers ? '<figure>' + tags.join('') + '</figure>' : ''
  return (
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Banana2UI • Alpha proof</title><style>body{margin:3vw;font:16px system-ui;color:#334}section{display:grid;grid-template-columns:repeat(3,1fr);gap:1vw}figure,div{margin:0;display:grid;overflow:hidden}img{grid-area:1/1;width:100%;height:auto}figure{max-width:540px}div{border:1px solid #ddd}div:nth-child(2){background:#18232a}div:nth-child(3){background:#e4b774}</style>' +
    stack +
    tags
      .map(
        (tag, i) =>
          '<p>' +
          rows[i].file +
          '</p><section><div>' +
          tag +
          '</div><div>' +
          tag +
          '</div><div>' +
          tag +
          '</div></section>',
      )
      .join('')
  )
}
function pack(out, files, meta) {
  const dest = resolve(out)
  assert(!existsSync(dest), 'Choose a new directory. Existing assets are preserved.')
  const base = dirname(dest)
  mkdirSync(base, { recursive: true })
  const stage = mkdtempSync(join(base, '.banana-'))
  try {
    const layers = meta.mode === 'layers'
    const paths = files.map((buf, i) => {
      const file = join(stage, layers ? 'layer-' + i + '.png' : 'asset.png')
      writeFileSync(file, buf, { flag: 'wx' })
      return file
    })
    const { images } = measure(paths)
    checkLayers(images, layers)
    const manifest = {
      ...meta,
      images,
      totalBytes: images.reduce((n, x) => n + x.bytes, 0),
      warnings: images
        .filter((r, i) => r.touchesEdge && (!layers || i))
        .map((r) => 'Inspect edge crop: ' + r.file),
    }
    writeFileSync(join(stage, 'manifest.json'), JSON.stringify(manifest, null, 2))
    writeFileSync(join(stage, 'proof.html'), proof(images, layers))
    renameSync(stage, dest)
    print({ dest, ...manifest })
  } finally {
    rmSync(stage, { recursive: true, force: true })
  }
}
async function main([action, mode, out, ratio, size, description, ...paths]) {
  if (action === 'inspect' || action === 'verify') {
    const inputs = process.argv.slice(3)
    assert(inputs.length > 0 && inputs.length <= 6)
    const result = measure(inputs)
    if (action === 'verify') checkLayers(result.images)
    return print(result)
  }
  if (action === 'agy') {
    assert(mode && out?.trim() && !ratio)
    assert(!existsSync(resolve(mode)), 'Choose an unused output directory')
    browser()
    const src = generateWithAgy(out, true)
    const ref = picture(src)
    try {
      return pack(mode, [Buffer.from(ref.src.split(',')[1], 'base64')], {
        mode: 'asset',
        provider: 'Antigravity CLI',
        model: 'unverified',
      })
    } catch (error) {
      throw Error(error.message + ' Original preserved at ' + src)
    }
  }
  if (action === 'import') {
    assert(mode && out && !ratio)
    const ref = picture(out)
    return pack(mode, [Buffer.from(ref.src.split(',')[1], 'base64')], {
      mode: 'import',
      provider: 'external-unverified',
    })
  }
  assert(
    ['preview', 'send'].includes(action) && ['asset', 'cutout', 'edit', 'layers'].includes(mode),
  )
  assert(
    ['1:1', '16:9', '9:16', '3:4', '4:3', '2:3', '3:2', '4:5', '5:4'].includes(ratio) &&
      ['1K', '2K'].includes(size) &&
      description?.trim(),
  )
  assert(
    paths.length <= 2 &&
      (mode === 'asset' || paths.length > 0) &&
      (mode !== 'layers' || paths.length === 1),
  )
  assert(!existsSync(resolve(out)), 'Choose an unused output directory')
  const refs = paths.map(picture)
  assert(
    refs.reduce((n, r) => n + r.bytes, 0) <= 14 * 1024 * 1024,
    'Reduce reference payload before upload',
  )
  if (mode === 'edit') checkLayers(measure([paths[0]]).images)
  if (mode === 'layers') {
    const [img] = measure(paths).images
    const [w, h] = ratio.split(':').map(Number)
    assert(
      Math.abs(img.width / img.height / (w / h) - 1) < 0.035,
      'Match source aspect ratio for layers',
    )
  }
  const input = { description, size, refs: refs.map((r) => r.src) }
  const body = requestBody(mode, input, ratio)
  if (action === 'preview') {
    for (const part of body.input)
      if (part.type === 'image') part.data = '[local reference omitted]'
    return print({ paths, requests: 1, body })
  }
  browser() // avoid billing a request if verification cannot run
  const images = await interact(
    process.env.GEMINI_API_KEY || '',
    mode,
    input,
    ratio,
    AbortSignal.timeout(360000),
  )
  pack(
    out,
    images.map((src) => Buffer.from(src.split(',')[1], 'base64')),
    { mode, model: body.model, ratio, size, references: refs.map((r) => r.sha256) },
  )
}
main(process.argv.slice(2)).catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
