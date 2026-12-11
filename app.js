import { clamp, layer, fromVision, difference } from './core.js'
import { style, filesFor, zip } from './export.js'
import { canvas, context, pixels, crop, bitmap, localDocument, raster, align, demo } from './bitmap.js'
const $ = (id) => document.getElementById(id)
const board = $('board'),
  space = $('space')
const el = (type, txt = '') => {
  const n = document.createElement(type)
  n.textContent = txt
  return n
}
let doc,
  ref,
  selected = -1,
  tab = 'design',
  zoom = 1,
  scale = 1,
  rev = 0,
  shot = null,
  importShot = false,
  action,
  controller
const history = []
const message = (s) => ($('status').textContent = s)
const current = () => doc.layers[selected]
const remember = () => {
  history.push({ doc: structuredClone(doc), ref, selected, name: $('title').textContent })
  if (history.length > 12) history.shift()
}
function load(next, image, title, pick) {
  if (doc) remember()
  doc = next
  ref = image
  selected = pick ?? doc.layers.length - 1
  $('title').textContent = title
  zoom = 1
  shot = null
  tab = 'design'
  paint()
}
async function sample() {
  const { doc, ref } = await demo()
  load(doc, ref, 'Nami · 濑户内海', 4)
}
function fit() {
  if (!doc || tab === 'code') return
  const pad = space.clientWidth < 600 ? 24 : 64
  scale =
    Math.max(0.02, Math.min((space.clientWidth - pad) / doc.W, (space.clientHeight - pad) / doc.H)) *
    zoom
  $('stage').style.width = doc.W * scale + 'px'
  $('stage').style.height = doc.H * scale + 'px'
  board.style.transform = 'scale(' + scale + ')'
  board.style.setProperty('--stroke', 1.25 / scale + 'px')
  $('fit').textContent = Math.round(scale * 100) + '%'
}
new ResizeObserver(fit).observe(space)
function pick(i) {
  selected = i
  tab = 'design'
  paint()
}
function patch(change) {
  if (!current()) return
  remember()
  doc.layers[selected] = layer({ ...current(), ...change }, doc.W, doc.H)
  paint()
}
function drawLayers() {
  $('layers').replaceChildren()
  $('count').textContent = doc.layers.length
  doc.layers.forEach((l, i) => {
    const row = el('div'),
      btn = el('button'),
      eye = el('button')
    row.className = i === selected ? 'chosen' : ''
    btn.append(el('i', { text: 'T', box: '□', image: '▧', button: '▢' }[l.kind]), el('span', l.name))
    btn.onclick = () => pick(i)
    eye.title = l.hidden ? '显示图层' : '隐藏图层'
    eye.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2 12Q12 -2 22 12Q12 26 2 12Z"/><circle cx="12" cy="12" r="3"/>' +
      (l.hidden ? '<path d="M2 2L22 22"/>' : '') +
      '</svg>'
    eye.onclick = () => {
      selected = i
      patch({ hidden: !l.hidden })
    }
    row.append(btn, eye)
    $('layers').prepend(row)
  })
}
function controls() {
  const l = current()
  $('props').replaceChildren()
  $('remove').disabled = !l
  if (!l) {
    $('props').textContent = '选择图层，或添加一段文字。'
    return
  }
  function field(label, key, type = 'number', items = null, full = false) {
    const wrap = el('label', label),
      input = el(items ? 'select' : type === 'textarea' ? 'textarea' : 'input')
    if (items) for (const [value, t] of Object.entries(items)) input.append(new Option(t, value))
    else if (type !== 'textarea') input.type = type
    input.value = l[key] === 'transparent' ? '#ffffff' : l[key]
    input.id = 'field-' + key
    input.onchange = () => {
      let next = { [key]: input.value }
      if (key === 'kind') {
        if (input.value === 'image') next.src = crop(ref, l)
        if (['text', 'button'].includes(input.value)) next.text = l.text || l.name
        if (input.value === 'button')
          Object.assign(next, { align: 'center', color: '#ffffff', fill: '#143b3d' })
      }
      patch(next)
    }
    if (full) wrap.className = 'full'
    wrap.append(input)
    $('props').append(wrap)
  }
  field('图层名称', 'name', 'text', null, true)
  field('类型', 'kind', null, { text: '文字', button: '按钮', image: '原图切片', box: '矩形' }, true)
  if (['text', 'button'].includes(l.kind)) field('内容', 'text', 'textarea', null, true)
  for (const [k, v] of Object.entries({ x: 'X', y: 'Y', w: '宽度', h: '高度' })) field(v, k)
  if (['text', 'button'].includes(l.kind)) {
    field('字号', 'size')
    field('字重', 'weight')
    field('字体', 'family', null, { sans: '无衬线', serif: '衬线', mono: '等宽' })
    field('对齐', 'align', null, { left: '左', center: '居中', right: '右' })
    field('文字颜色', 'color', 'color')
  }
  if (l.kind !== 'image') field(l.fill === 'transparent' ? '背景 · 透明' : '背景', 'fill', 'color')
  field('圆角', 'radius')
  if (l.fill !== 'transparent') {
    const reset = el('button', '去除填色')
    reset.onclick = () => patch({ fill: 'transparent' })
    $('props').append(reset)
  }
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text)
    message('已复制到剪贴板')
  } catch {
    message('复制失败，请手动选择文本')
  }
}
function colors() {
  $('colors').replaceChildren()
  const list = JSON.parse(
    filesFor({ ...doc, layers: doc.layers.filter((l) => l.kind !== 'image') }, 'html')['tokens.json'],
  ).colors
  const p = pixels(ref).data,
    hist = new Map()
  for (let k = 0; k < p.length; k += 4 * Math.max(1, Math.floor(p.length / 45000))) {
    const c = '#' + [0, 1, 2].map((n) => p[k + n].toString(16).padStart(2, '0')).join('')
    hist.set(c, (hist.get(c) || 0) + 1)
  }
  for (const [c] of [...hist].sort((a, b) => b[1] - a[1])) {
    if (list.length >= 9) break
    if (
      list.every((d) =>
        [1, 3, 5].some(
          (i) => Math.abs(parseInt(d.slice(i, i + 2), 16) - parseInt(c.slice(i, i + 2), 16)) > 35,
        ),
      )
    )
      list.push(c)
  }
  for (const c of list.slice(0, 12)) {
    const b = el('button')
    b.title = c
    b.style.background = c
    b.onclick = () => copy(c)
    $('colors').append(b)
  }
}
function drag(e, i, node) {
  if (e.button !== 0) return
  const l = doc.layers[i],
    x = l.x,
    y = l.y,
    sx = e.clientX,
    sy = e.clientY
  let moved = false
  node.setPointerCapture(e.pointerId)
  node.onpointermove = (event) => {
    const dx = (event.clientX - sx) / scale,
      dy = (event.clientY - sy) / scale
    if (!moved && Math.abs(dx) + Math.abs(dy) < 2) return
    if (!moved) {
      remember()
      moved = true
    }
    l.x = clamp(x + dx, 0, doc.W - l.w)
    l.y = clamp(y + dy, 0, doc.H - l.h)
    node.style.left = l.x + 'px'
    node.style.top = l.y + 'px'
  }
  node.onpointerup = node.onpointercancel = () => {
    node.onpointermove = null
    pick(i)
  }
}
async function paint() {
  const version = ++rev
  $('undo').disabled = !history.length
  $('dims').textContent = doc.W + ' × ' + doc.H
  $('compare').hidden = tab !== 'diff'
  $('clearShot').hidden = !shot
  $('refine').disabled = !!shot
  $('codebox').hidden = tab !== 'code'
  space.hidden = tab === 'code'
  $('zoom').hidden = tab === 'code'
  document
    .querySelectorAll('[data-tab]')
    .forEach((b) => b.classList.toggle('active', b.dataset.tab === tab))
  drawLayers()
  controls()
  colors()
  board.replaceChildren()
  Object.assign(board.style, { width: doc.W + 'px', height: doc.H + 'px', background: doc.background })
  fit()
  if (tab === 'code') {
    code()
    message('按比例缩放的单屏组件')
    return
  }
  if (tab === 'design') {
    doc.layers.forEach((l, i) => {
      if (l.hidden) return
      const n = el(
        l.kind === 'image' ? 'img' : l.kind === 'button' ? 'button' : 'div',
        l.kind === 'box' ? '' : l.text,
      )
      n.style.cssText = style(l, doc.W, doc.H, 'fixed')
      if (l.kind === 'image') {
        n.src = l.src
        n.draggable = false
        n.alt = l.name
      }
      n.className = i === selected ? 'picked' : ''
      n.onpointerdown = (e) => drag(e, i, n)
      board.append(n)
    })
    message('选择或拖动图层')
    return
  }
  if (tab === 'ref') {
    ref.className = 'preview'
    board.append(ref)
    message('参考原稿')
    return
  }
  try {
    const actual = shot || (await raster(doc))
    if (version !== rev) return
    const { error, heat } = difference(pixels(ref).data, pixels(actual).data)
    const c = canvas(doc.W, doc.H)
    context(c).putImageData(new ImageData(heat, doc.W, doc.H), 0, 0)
    c.className = 'preview'
    board.append(c)
    message((shot ? '实现截图' : '图层渲染') + ' · RGB 平均误差 ' + (error * 100).toFixed(3) + '%')
  } catch {
    message('当前浏览器无法栅格化，试用 Chrome 或上传截图。')
  }
}
function code() {
  const files = filesFor(doc, $('target').value)
  const names = Object.keys(files).filter((k) => typeof files[k] === 'string')
  $('filename').replaceChildren(...names.map((n) => new Option(n, n)))
  $('filename').onchange = () => ($('source').textContent = files[$('filename').value])
  $('filename').onchange()
}
$('undo').onclick = () => {
  const h = history.pop()
  if (!h) return
  doc = h.doc
  ref = h.ref
  selected = h.selected
  $('title').textContent = h.name
  shot = null
  tab = 'design'
  paint()
}
$('add').onclick = () => {
  remember()
  doc.layers.push(
    layer(
      {
        kind: 'text',
        text: '新文字',
        name: '文字',
        x: doc.W * 0.1,
        y: doc.H * 0.45,
        w: doc.W * 0.5,
        h: doc.H * 0.1,
        size: doc.W * 0.04,
      },
      doc.W,
      doc.H,
    ),
  )
  pick(doc.layers.length - 1)
}
$('remove').onclick = () => {
  if (current()) {
    remember()
    doc.layers.splice(selected, 1)
    pick(Math.min(selected, doc.layers.length - 1))
  }
}
$('minus').onclick = () => {
  zoom = Math.max(0.3, zoom / 1.25)
  fit()
}
$('plus').onclick = () => {
  zoom = Math.min(6, zoom * 1.25)
  fit()
}
$('fit').onclick = () => {
  zoom = 1
  fit()
}
$('sample').onclick = sample
$('quick').onchange = () => {
  $('target').value = $('quick').value
  $('target').onchange()
}
$('target').onchange = () => {
  $('quick').value = $('target').value
  $('format').value = $('target').value
  if (tab === 'code') code()
}
$('format').onchange = () => {
  $('target').value = $('quick').value = $('format').value
  code()
}
$('copy').onclick = () => copy($('source').textContent)
$('export').onclick = () => {
  const url = URL.createObjectURL(zip(filesFor(doc, $('target').value)))
  const a = el('a')
  a.href = url
  a.download = 'product-ui-design-' + $('target').value + '.zip'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
document.querySelectorAll('[data-tab]').forEach(
  (b) =>
    (b.onclick = () => {
      tab = b.dataset.tab
      paint()
    }),
)
$('clearShot').onclick = () => {
  shot = null
  paint()
}
$('refine').onclick = async () => {
  const version = rev
  const btn = $('refine')
  btn.disabled = true
  message('正在核对位移…')
  try {
    const result = await align(doc, ref)
    if (version !== rev) return
    if (result.doc !== doc) {
      remember()
      doc = result.doc
      await paint()
    }
    message('误差 ' + (result.before * 100).toFixed(3) + '% → ' + (result.after * 100).toFixed(3) + '%')
  } catch {
    message('对齐失败，请检查浏览器的图片支持。')
  } finally {
    btn.disabled = !!shot
  }
}
for (const id of ['open', 'shot'])
  $(id).onclick = () => {
    importShot = id === 'shot'
    $('file').value = ''
    $('file').click()
  }
$('file').onchange = async () => {
  const f = $('file').files[0]
  if (!f) return
  if (f.size > 16 * 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp'].includes(f.type))
    return message('请用 16 MB 以内的 PNG、JPG 或 WebP')
  const url = URL.createObjectURL(f)
  try {
    const c = await bitmap(url)
    if (importShot) {
      if (c.width !== ref.width || c.height !== ref.height) return message('请导入与原稿相同尺寸的截图')
      shot = c
      tab = 'diff'
      await paint()
    } else {
      load(localDocument(c), c, f.name)
      message('本地按留白切片，文字可手动转换')
    }
  } catch {
    message('无法读取图片')
  } finally {
    URL.revokeObjectURL(url)
  }
}
const local = location.hostname === '127.0.0.1' || location.hostname === 'localhost'
const modal = $('dialog')
for (const id of ['generate', 'analyze', 'split'])
  $(id).onclick = () => {
    action = id
    $('modalTitle').textContent = { generate: '生成设计稿', analyze: '识别组件', split: '拆分透明图层' }[
      id
    ]
    $('briefbox').hidden = id !== 'generate' || !local
    $('local').hidden = local
    $('go').hidden = !local
    $('error').textContent = ''
    $('intro').textContent = local
      ? {
          generate: '发送描述给 Nano Banana 3 生成单张原稿。需要三稿选一时，请使用 Product UI Design Skill。',
          analyze: '将原稿发给 Gemini 3.8 Flash 识别文字、按钮、配图与布局。',
          split: '将原稿发给 Nano Banana 3 拆分背景、插画和前景。图层保留为位图。',
        }[id] + ' 会使用你的 API 配额，可能产生费用。'
      : '公开演示仅在浏览器本地处理图片。启动本地版后才能调用 Google 模型。'
    modal.showModal()
  }
modal.onclose = () => controller?.abort()
$('go').onclick = async () => {
  if (action === 'generate' && !$('prompt').value.trim())
    return ($('error').textContent = '请先填写设计需求。')
  const req = new AbortController()
  controller = req
  $('go').disabled = true
  $('error').textContent = '正在生成，可关闭窗口停止等待。'
  const ratio = ['16:9', '9:16', '4:3', '3:4', '1:1']
    .map((r) => [r, r.split(':').map(Number)])
    .sort(
      ([, a], [, b]) => Math.abs(a[0] / a[1] - doc.W / doc.H) - Math.abs(b[0] / b[1] - doc.W / doc.H),
    )[0][0]
  try {
    const response = await fetch('/api/gemini', {
      method: 'POST',
      signal: req.signal,
      headers: { 'Content-Type': 'application/json', 'X-Banana2UI': 'studio' },
      body: JSON.stringify({
        mode: action,
        input: action === 'generate' ? $('prompt').value : ref.toDataURL(),
        ratio: action === 'generate' ? $('ratio').value : ratio,
      }),
    })
    const { result, error } = await response.json()
    if (!response.ok) throw Error(error || '无法处理图片，请检查文件大小。')
    const { W, H } = doc
    if (action === 'generate') {
      const c = await bitmap(result[0])
      if (!req.signal.aborted) load(localDocument(c), c, 'Nano Banana 3')
    } else if (action === 'analyze')
      load(
        fromVision(result, W, H, (r) => crop(ref, r)),
        ref,
        $('title').textContent,
      )
    else {
      const layers = await Promise.all(
        result.map(async (src, i) => {
          const image = new Image()
          image.src = src
          await image.decode()
          const c = canvas(W, H)
          context(c).drawImage(image, 0, 0, W, H)
          return layer({ kind: 'image', name: '图层 ' + (i + 1), src: c.toDataURL(), w: W, h: H }, W, H)
        }),
      )
      if (!req.signal.aborted) load({ W, H, background: '#ffffff', layers }, ref, $('title').textContent)
    }
    if (!req.signal.aborted) modal.close()
  } catch (e) {
    if (!req.signal.aborted) $('error').textContent = e.message
  } finally {
    $('go').disabled = false
  }
}
await sample()
