// Decode locally in a disposable Chromium profile. No page, URL or user script is loaded.
import { existsSync, lstatSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { join, basename } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'

export function browser() {
  const path = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    join(process.env.PROGRAMFILES || 'C:\\Program Files', 'Google/Chrome/Application/chrome.exe'),
  ].find((p) => p && existsSync(p))
  if (!path) throw Error('Set CHROME_PATH to a Chromium executable for pixel checks.')
  return path
}
export function picture(file) {
  const stat = lstatSync(file)
  if (!stat.isFile() || stat.size > 24 * 1024 * 1024)
    throw Error('Expected a regular image up to 24 MiB')
  const b = readFileSync(file)
  let type
  if (
    b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' &&
    b.length >= 45 &&
    b.toString('ascii', b.length - 8, b.length - 4) === 'IEND'
  )
    type = 'png'
  else if (b[0] === 255 && b[1] === 216) type = 'jpeg'
  else throw Error('Expected a PNG or JPEG')
  return {
    type,
    src: 'data:image/' + type + ';base64,' + b.toString('base64'),
    bytes: b.length,
    sha256: createHash('sha256').update(b).digest('hex'),
  }
}
// Serialized into a static, offline page. Compute over actual coverage, not just PNG metadata.
function sample(img) {
  const w = img.naturalWidth,
    h = img.naturalHeight
  if (!w || !h || w * h > 20000000 || Math.max(w, h) > 8192)
    throw Error('Invalid image or excessive dimensions')
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0)
  const p = ctx.getImageData(0, 0, w, h).data
  let min = 255,
    max = 0,
    empty = 0,
    partial = 0,
    x0 = w,
    y0 = h,
    x1 = -1,
    y1 = -1
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const a = p[4 * (y * w + x) + 3]
      min = Math.min(min, a)
      max = Math.max(max, a)
      if (a < 16) {
        empty++
        continue
      }
      if (a < 255) partial++
      x0 = Math.min(x0, x)
      y0 = Math.min(y0, y)
      x1 = Math.max(x1, x)
      y1 = Math.max(y1, y)
    }
  const bounds = x1 < 0 ? null : [x0, y0, x1 + 1, y1 + 1]
  canvas.width = 96
  canvas.height = 96
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, 96, 96)
  ctx.drawImage(img, 0, 0, 96, 96)
  const thumb = ctx.getImageData(0, 0, 96, 96).data
  const grey = [],
    edges = Array(144).fill(0),
    colors = {}
  for (let y = 0; y < 96; y++)
    for (let x = 0; x < 96; x++) {
      const i = 96 * y + x,
        k = i * 4
      const g = 0.2126 * thumb[k] + 0.7152 * thumb[k + 1] + 0.0722 * thumb[k + 2]
      grey.push(g)
      const hex =
        '#' +
        [0, 1, 2]
          .map((j) => (Math.round(thumb[k + j] / 17) * 17).toString(16).padStart(2, '0'))
          .join('')
      colors[hex] = (colors[hex] || 0) + 1
      edges[Math.floor(y / 8) * 12 + Math.floor(x / 8)] +=
        (x ? Math.abs(g - grey[i - 1]) : 0) + (y ? Math.abs(g - grey[i - 96]) : 0)
    }
  const palette = Object.entries(colors)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([hex, n]) => [hex, +(n / 9216).toFixed(3)])
  return {
    width: w,
    height: h,
    minAlpha: min,
    maxAlpha: max,
    empty,
    partial,
    bounds,
    touchesEdge: !!bounds && (x0 === 0 || y0 === 0 || x1 === w - 1 || y1 === h - 1),
    palette,
    edges,
  }
}
export function measure(files) {
  const pics = files.map(picture)
  const dir = mkdtempSync(join(tmpdir(), 'b2-pixels-'))
  try {
    const page = join(dir, 'index.html')
    writeFileSync(
      page,
      '<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; script-src \'unsafe-inline\'"><body>' +
        pics.map((p) => '<img src="' + p.src + '">').join('') +
        '<script>window.onload=()=>{try{document.body.textContent=JSON.stringify(Array.from(document.images,' +
        sample.toString() +
        '))}catch(e){document.body.textContent="failed"}}</script>',
    )
    const r = spawnSync(
      browser(),
      [
        '--headless',
        '--disable-extensions',
        '--disable-background-networking',
        '--no-first-run',
        '--no-default-browser-check',
        '--user-data-dir=' + dir,
        '--dump-dom',
        pathToFileURL(page).href,
      ],
      { encoding: 'utf8', timeout: 90000 },
    )
    const data = r.stdout?.match(/<body>(\[.*?\])<\/body>/)?.[1]
    if (r.status !== 0 || !data)
      throw Error(
        'Chromium could not decode these images. Check dimensions, file contents and browser.',
      )
    const rows = JSON.parse(data)
    const pairs = []
    for (const [i, a] of rows.entries())
      for (let j = 0; j < i; j++) {
        const b = rows[j],
          dot = (u, v) => u.reduce((s, n, k) => s + n * v[k], 0)
        const norm = Math.sqrt(dot(a.edges, a.edges) * dot(b.edges, b.edges))
        const sim = norm ? dot(a.edges, b.edges) / norm : null
        pairs.push({
          files: [basename(files[j]), basename(files[i])],
          edgeSimilarity: sim === null ? null : +sim.toFixed(3),
          review:
            sim === null
              ? 'check blank image'
              : sim > 0.94
                ? 'inspect for same skeleton'
                : 'inspect task and hierarchy',
        })
      }
    return {
      images: rows.map(({ edges, ...row }, i) => {
        const { src, ...meta } = pics[i]
        return { file: basename(files[i]), ...meta, ...row }
      }),
      pairs,
    }
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 })
  }
}
export function checkLayers(images, layers = false) {
  if ((!layers && images.length !== 1) || (layers && (images.length < 3 || images.length > 6)))
    throw Error('Unexpected number of images')
  for (const [i, row] of images.entries()) {
    if (row.type !== 'png' || row.width !== images[0].width || row.height !== images[0].height)
      throw Error('Use same-size registered PNGs')
    if (layers && i === 0) {
      if (row.minAlpha !== 255) throw Error('Background must be opaque')
    } else if (!row.bounds || row.empty < Math.ceil(row.width * row.height * 0.001))
      throw Error('No usable transparency or foreground: ' + row.file)
  }
}
