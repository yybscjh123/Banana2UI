import { escapeHTML as esc, families, layer, hex } from './core.js'
const round = (n) => Number(n.toFixed(5))
export function style(l, W, H, mode = 'web') {
  const wx = mode === 'wx',
    fixed = mode === 'fixed'
  const length = (n) =>
    fixed ? n + 'px' : wx ? round((750 * n) / W) + 'rpx' : round((100 * n) / W) + 'cqw'
  return (
    [
      'position:absolute',
      'box-sizing:border-box',
      'overflow:hidden',
      'margin:0',
      'padding:0',
      'border:0',
      'left:' + length(l.x),
      'top:' + length(l.y),
      'width:' + length(l.w),
      'height:' + length(l.h),
      'border-radius:' + length(l.radius),
      'background:' + l.fill,
      ...(['button', 'text'].includes(l.kind)
        ? [
            'display:flex',
            'align-items:center',
            'justify-content:' + { left: 'flex-start', center: 'center', right: 'flex-end' }[l.align],
            'white-space:pre-wrap',
            'line-height:1.1',
            'text-align:' + l.align,
            'font-family:' + families[l.family],
            'font-size:' + length(l.size),
            'font-weight:' + l.weight,
            'color:' + l.color,
          ]
        : []),
    ].join(';') + ';'
  )
}
export function renderXML(doc) {
  return doc.layers
    .filter((l) => !l.hidden)
    .map((l) => {
      const tag = l.kind === 'image' ? 'img' : l.kind === 'button' ? 'button' : 'div'
      const attrs = 'style="' + style(l, doc.W, doc.H, 'fixed') + '"'
      if (tag === 'img') return '<img alt="" src="' + l.src + '" ' + attrs + ' />'
      return '<' + tag + ' ' + attrs + '>' + (l.kind === 'box' ? '' : esc(l.text)) + '</' + tag + '>'
    })
    .join('')
}
const cleanText = (s) => JSON.stringify(s).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e')
export function filesFor(doc, format) {
  const { W, H } = doc,
    bg = hex(doc.background),
    files = {},
    imports = [],
    labels = []
  const layers = doc.layers.filter((l) => !l.hidden).map((l) => layer(l, W, H))
  const wx = format === 'wechat',
    jsx = format === 'react',
    vue = format === 'vue'
  const css = [
    '.b2ui { position:relative; width:100%; overflow:hidden; background:' +
      bg +
      '; ' +
      (wx
        ? 'height:' + round((H / W) * 750) + 'rpx;'
        : 'container-type:inline-size; aspect-ratio:' + W + ' / ' + H + ';') +
      ' }',
  ]
  if (wx) css.push('.b2ui button::after { border:0; }')
  const markup = layers
    .map((l, i) => {
      const id = 'layer-' + i,
        cls = 'b2-' + i,
        tag =
          l.kind === 'image'
            ? wx
              ? 'image'
              : 'img'
            : l.kind === 'button'
              ? 'button'
              : wx
                ? 'view'
                : l.kind === 'text'
                  ? 'p'
                  : 'div'
      const attr = (jsx ? 'className' : 'class') + '="' + cls + '"'
      css.push('.b2ui .' + cls + ' { ' + style(l, W, H, wx ? 'wx' : 'web').replaceAll(';', '; ') + '}')
      if (l.kind === 'image') {
        if (!l.src) throw Error('Missing PNG asset')
        const path = 'assets/' + id + '.png'
        files[path] = Uint8Array.from(atob(l.src.split(',')[1]), (c) => c.charCodeAt(0))
        if (jsx) imports.push('import image' + i + ' from "./' + path + '";')
        const src = jsx ? '{image' + i + '}' : '"' + (wx ? '/' : './') + path + '"'
        return (
          '    <' + tag + ' ' + attr + ' src=' + src + (wx ? ' mode="scaleToFill"' : ' alt=""') + ' />'
        )
      }
      const text = l.kind === 'box' ? '' : l.text
      labels.push(text)
      const body = wx
        ? '{{labels[' + (labels.length - 1) + ']}}'
        : jsx
          ? '{' + cleanText(text) + '}'
          : vue
            ? ''
            : esc(text)
      return (
        '    <' +
        tag +
        ' ' +
        attr +
        (vue ? ' v-text="' + esc(cleanText(text)) + '"' : '') +
        (tag === 'button' && !wx ? ' type="button"' : '') +
        '>' +
        body +
        '</' +
        tag +
        '>'
      )
    })
    .join('\n')
  const styles = css.join('\n')
  const root = wx ? 'view' : 'main'
  const content =
    '  <' + root + ' ' + (jsx ? 'className' : 'class') + '="b2ui">\n' + markup + '\n  </' + root + '>'
  if (wx) {
    files['app.json'] = JSON.stringify(
      { pages: ['pages/index/index'], window: { navigationBarTitleText: 'Product UI Design' } },
      null,
      2,
    )
    files['app.js'] = 'App({})\n'
    files['project.config.json'] = JSON.stringify(
      { appid: 'touristappid', projectname: 'product-ui-design', compileType: 'miniprogram' },
      null,
      2,
    )
    files['pages/index/index.wxml'] = content
    files['pages/index/index.wxss'] = styles
    files['pages/index/index.js'] = 'Page({ data: { labels: ' + cleanText(labels) + ' } })\n'
    files['pages/index/index.json'] = '{}'
  } else if (jsx) {
    files['Design.jsx'] = [
      'import React from "react";',
      'import "./design.css";',
      ...imports,
      '',
      'export default function Design() {',
      ' return (',
      content,
      ' );',
      '}',
    ].join('\n')
    files['design.css'] = styles
  } else if (vue)
    files['Design.vue'] =
      '<template>\n' + content + '\n</template>\n<style scoped>\n' + styles + '\n</style>\n'
  else {
    files['index.html'] =
      '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Design</title><link rel="stylesheet" href="design.css"></head>\n<body>\n' +
      content +
      '\n</body></html>'
    files['design.css'] = 'body { margin:0; }\n' + styles
  }
  const unique = (a) => [...new Set(a)]
  files['tokens.json'] = JSON.stringify(
    {
      width: W,
      height: H,
      colors: unique(
        [
          bg,
          ...layers.flatMap((l) => [l.fill, ...(['text', 'button'].includes(l.kind) ? [l.color] : [])]),
        ].filter((c) => c !== 'transparent'),
      ),
      fonts: unique(layers.filter((l) => ['text', 'button'].includes(l.kind)).map((l) => l.size)),
      radii: unique(layers.map((l) => l.radius)),
    },
    null,
    2,
  )
  return files
}
// Standard uncompressed ZIP. Asset bytes are already PNG compressed.
const table = Array.from({ length: 256 }, (_, i) => {
  for (let n = 0; n < 8; n++) i = (i >>> 1) ^ (i & 1 ? 0xedb88320 : 0)
  return i
})
export function zip(files) {
  const encoder = new TextEncoder(),
    local = [],
    central = []
  let at = 0,
    dirLength = 0
  function record(n, fields) {
    const buffer = new Uint8Array(n),
      v = new DataView(buffer.buffer)
    for (const [pos, val, width = 2] of fields)
      width === 2 ? v.setUint16(pos, val, true) : v.setUint32(pos, val, true)
    return buffer
  }
  for (const [name, value] of Object.entries(files)) {
    const path = encoder.encode(name),
      bytes = typeof value === 'string' ? encoder.encode(value) : value
    let crc = 0xffffffff
    for (const b of bytes) crc = (crc >>> 8) ^ table[(crc ^ b) & 255]
    const common = [
      [4, 20],
      [6, 2048],
      [12, 33],
      [14, ~crc, 4],
      [18, bytes.length, 4],
      [22, bytes.length, 4],
      [26, path.length],
    ]
    const entry = record(30, [[0, 0x04034b50, 4], ...common])
    const dir = record(46, [
      [0, 0x02014b50, 4],
      [4, 20],
      ...common.map(([p, ...rest]) => [p + 2, ...rest]),
      [42, at, 4],
    ])
    local.push(entry, path, bytes)
    central.push(dir, path)
    at += entry.length + path.length + bytes.length
    dirLength += dir.length + path.length
  }
  const n = Object.keys(files).length
  return new Blob(
    [
      ...local,
      ...central,
      record(22, [
        [0, 0x06054b50, 4],
        [8, n],
        [10, n],
        [12, dirLength, 4],
        [16, at, 4],
      ]),
    ],
    { type: 'application/zip' },
  )
}
