import { layer, segment, difference, offset } from './core.js'
import { renderXML } from './export.js'
export const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
export function context(c) {
  return c.getContext('2d', { willReadFrequently: true })
}
export function pixels(c) {
  return context(c).getImageData(0, 0, c.width, c.height)
}
export async function decode(src) {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}
export function crop(c, { x, y, w, h }) {
  const sub = canvas(w, h)
  context(sub).drawImage(c, x, y, w, h, 0, 0, w, h)
  return sub.toDataURL()
}
export async function bitmap(src) {
  const img = await decode(src)
  const scale = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight))
  const c = canvas(
    Math.max(1, Math.round(img.naturalWidth * scale)),
    Math.max(1, Math.round(img.naturalHeight * scale)),
  )
  const ctx = context(c)
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.drawImage(img, 0, 0, c.width, c.height)
  return c
}
export function localDocument(c) {
  const { width: W, height: H } = c
  const { rects, background } = segment(pixels(c))
  const layers = rects.map((rect, i) =>
    layer({ ...rect, src: crop(c, rect), name: '切片 ' + (i + 1), kind: 'image' }, W, H),
  )
  return { W, H, background, layers }
}
// Rasterize the same layout used by the editable DOM through Chromium's SVG renderer.
export async function raster(doc) {
  const { W, H } = doc
  const xml =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    W +
    '" height="' +
    H +
    '"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="width:' +
    W +
    'px;height:' +
    H +
    'px;position:relative;background:' +
    doc.background +
    '">' +
    renderXML(doc) +
    '</div></foreignObject></svg>'
  const img = await decode('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml))
  const result = canvas(W, H)
  context(result).drawImage(img, 0, 0)
  return result
}
export async function align(doc, ref) {
  const { W, H } = doc,
    a = pixels(ref).data,
    b = pixels(await raster(doc)).data
  const before = difference(a, b).error
  const layers = doc.layers.map((l) => {
    if (l.hidden || l.w * l.h >= W * H * 0.8) return l
    const [dx, dy] = offset(a, b, W, H, l)
    return { ...l, x: l.x + dx, y: l.y + dy }
  })
  const next = { ...doc, layers }
  const after = difference(a, pixels(await raster(next)).data).error
  return { before, after: Math.min(before, after), doc: after < before ? next : doc }
}
export async function demo() {
  const W = 1200,
    H = 750,
    art = await bitmap('./islands.svg')
  const rows = [
    { name: '濑户内海插画', kind: 'image', x: 0, y: 0, w: W, h: H, src: art.toDataURL() },
    { name: '品牌', text: 'Nami.', x: 63, y: 31, w: 180, h: 50, size: 39, family: 'serif', weight: 700 },
    {
      name: '导航',
      text: 'The islands       Timetable       Travel guide',
      x: 670,
      y: 35,
      w: 460,
      h: 40,
      size: 18,
      align: 'right',
    },
    {
      name: '路线',
      text: '01    /    UNO  —  NAOSHIMA',
      x: 68,
      y: 155,
      w: 440,
      h: 30,
      size: 16,
      weight: 700,
    },
    { name: '目的地', text: 'Setouchi', x: 58, y: 189, w: 595, h: 144, size: 128, family: 'serif' },
    {
      name: '介绍',
      text: 'A slower way across the Inland Sea.',
      x: 69,
      y: 337,
      w: 600,
      h: 41,
      size: 26,
    },
    {
      name: '查询船班',
      text: 'Find a ferry    →',
      x: 69,
      y: 403,
      w: 210,
      h: 57,
      size: 19,
      weight: 500,
      kind: 'button',
      align: 'center',
      radius: 30,
      fill: '#143b3d',
      color: '#ffffff',
    },
    { name: '日期', text: 'Oct 18', x: 307, y: 411, w: 115, h: 41, size: 19, weight: 700 },
  ]
  const doc = {
    W,
    H,
    background: '#f6efdb',
    layers: rows.map((r) => layer({ kind: 'text', color: '#143b3d', ...r }, W, H)),
  }
  const ref = await raster(doc)
  return { doc, ref }
}
