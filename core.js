export const clamp = (v, min, max) => Math.min(max, Math.max(min, Math.round(Number(v) || 0)))
export const hex = (v, fallback = '#ffffff') =>
  /^#[\da-f]{6}$/i.test(String(v)) ? v.toLowerCase() : fallback
export const escapeHTML = (v) =>
  String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
export const families = { sans: 'Arial, sans-serif', serif: 'Georgia, serif', mono: 'monospace' }
export function layer(item, W, H) {
  const x = clamp(item.x, 0, W - 1),
    y = clamp(item.y, 0, H - 1)
  const kind = ['image', 'box', 'text', 'button'].includes(item.kind) ? item.kind : 'box'
  return {
    kind,
    name: String(item.name || kind).slice(0, 70),
    text: String(item.text ?? '').slice(0, 1200),
    x,
    y,
    w: clamp(item.w, 1, W - x),
    h: clamp(item.h, 1, H - y),
    size: clamp(item.size || 18, 1, W),
    radius: clamp(item.radius, 0, W),
    weight: clamp(item.weight || 400, 100, 900),
    family: Object.hasOwn(families, item.family) ? item.family : 'sans',
    align: ['left', 'center', 'right'].includes(item.align) ? item.align : 'left',
    color: hex(item.color, '#192521'),
    fill: hex(item.fill, 'transparent'),
    hidden: !!item.hidden,
    ...(kind === 'image' &&
    typeof item.src === 'string' &&
    /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(item.src)
      ? { src: item.src }
      : {}),
  }
}
export function fromVision(data, W, H, crop) {
  if (!Array.isArray(data?.layers) || !data.layers.length) throw Error('Empty layout')
  const layers = data.layers.slice(0, 60).map((item) => {
    if (!Array.isArray(item.box) || item.box.length !== 4 || !item.box.every(Number.isFinite))
      throw Error('Invalid layer bounds')
    const [top, left, bottom, right] = item.box
    if (right <= left || bottom <= top) throw Error('Invalid layer bounds')
    const l = layer(
      {
        ...item,
        x: (left * W) / 1000,
        y: (top * H) / 1000,
        w: ((right - left) * W) / 1000,
        h: ((bottom - top) * H) / 1000,
        size: (item.size * W) / 1000,
        radius: (item.radius * W) / 1000,
      },
      W,
      H,
    )
    if (l.kind === 'image') l.src = crop(l)
    return l
  })
  return { W, H, background: hex(data.background), layers }
}
// Whitespace cuts recursively separate rows and columns. Retain pixels instead of guessing text.
export function segment({ width: W, height: H, data }) {
  const sample = (x, y) => Array.from(data.slice((y * W + x) * 4, (y * W + x) * 4 + 3))
  const bg = sample(0, 0),
    mask = new Uint8Array(W * H)
  for (let i = 0; i < mask.length; i++)
    mask[i] = Math.max(...bg.map((c, k) => Math.abs(c - data[i * 4 + k]))) > 24 ? 1 : 0
  const rects = []
  function cut(x, y, w, h, depth) {
    const rows = new Uint32Array(h),
      cols = new Uint32Array(w)
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++)
        if (mask[(y + j) * W + x + i]) {
          rows[j]++
          cols[i]++
        }
    const a = cols.findIndex(Boolean),
      b = rows.findIndex(Boolean)
    if (a < 0 || b < 0) return
    const e = cols.findLastIndex(Boolean),
      f = rows.findLastIndex(Boolean)
    let best = 0,
      at = 0,
      vertical = false
    for (const [line, start, end, v] of [
      [rows, b, f, false],
      [cols, a, e, true],
    ]) {
      let gap = 0
      for (let i = start; i <= end; i++) {
        gap = line[i] ? 0 : gap + 1
        if (gap > best) {
          best = gap
          at = i - Math.floor(gap / 2)
          vertical = v
        }
      }
    }
    if (depth >= 5 || best < Math.max(4, Math.round(Math.min(W, H) * 0.013))) {
      rects.push({ x: x + a, y: y + b, w: e - a + 1, h: f - b + 1 })
      return
    }
    if (vertical) {
      cut(x, y, at, h, depth + 1)
      cut(x + at, y, w - at, h, depth + 1)
    } else {
      cut(x, y, w, at, depth + 1)
      cut(x, y + at, w, h - at, depth + 1)
    }
  }
  cut(0, 0, W, H, 0)
  if (!rects.length) rects.push({ x: 0, y: 0, w: W, h: H })
  return { background: '#' + bg.map((n) => n.toString(16).padStart(2, '0')).join(''), rects }
}
export function difference(a, b) {
  if (a.length !== b.length || !a.length) throw Error('Mismatched image buffers')
  const heat = new Uint8ClampedArray(a.length)
  let error = 0
  for (let i = 0; i < a.length; i += 4) {
    const d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])
    error += d
    heat[i] = Math.min(255, 18 + d * 2)
    heat[i + 1] = Math.min(255, 23 + d * 0.35)
    heat[i + 2] = Math.min(255, 30 + d * 0.15)
    heat[i + 3] = 255
  }
  return { error: error / ((a.length / 4) * 765), heat }
}
// Search the rendered pixels for a local translation, then let a fresh full render validate it.
export function offset(ref, actual, W, H, l, limit = 8) {
  const step = Math.max(1, Math.ceil(Math.sqrt((l.w * l.h) / 3200)))
  let best = Infinity,
    move = [0, 0]
  function score(dx, dy) {
    if (l.x + dx < 0 || l.y + dy < 0 || l.x + l.w + dx > W || l.y + l.h + dy > H) return
    let total = 0
    for (let y = l.y; y < l.y + l.h; y += step)
      for (let x = l.x; x < l.x + l.w; x += step) {
        const i = (y * W + x) * 4,
          j = i + (dy * W + dx) * 4
        total +=
          Math.abs(actual[i] - ref[j]) +
          Math.abs(actual[i + 1] - ref[j + 1]) +
          Math.abs(actual[i + 2] - ref[j + 2])
      }
    if (total < best) {
      move = [dx, dy]
      best = total
    }
  }
  score(0, 0)
  if (best) for (let y = -limit; y <= limit; y++) for (let x = -limit; x <= limit; x++) score(x, y)
  return move
}
