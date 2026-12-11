import './scripts/demos.mjs'
// Only serve the public studio, including when a user puts credentials in the project root.
import { interact } from './skills/product-ui-design/scripts/gemini.mjs'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.txt': 'text/plain',
}
const port = Number(process.env.PORT || 4173)
createServer(async (req, res) => {
  const path = req.url.split('?')[0]
  const file = path === '/' ? '/index.html' : path
  const host = '127.0.0.1:' + port
  if (req.headers.host !== host && req.headers.host !== 'localhost:' + port)
    return res.writeHead(403).end()
  if (path === '/api/gemini' && req.method === 'POST') {
    if (
      req.headers.origin !== 'http://' + req.headers.host ||
      req.headers['content-type'] !== 'application/json' ||
      req.headers['x-banana2ui'] !== 'studio'
    )
      return res.writeHead(403).end()
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    const key = process.env.GEMINI_API_KEY
    if (!key)
      return res
        .writeHead(503)
        .end(JSON.stringify({ error: 'Set GEMINI_API_KEY and restart the local server.' }))
    try {
      const chunks = []
      let size = 0
      for await (const part of req) {
        size += part.length
        if (size > 20 * 1024 * 1024) return res.writeHead(413).end('{}')
        chunks.push(part)
      }
      const { mode, input, ratio } = JSON.parse(Buffer.concat(chunks))
      if (
        !['generate', 'analyze', 'split'].includes(mode) ||
        typeof input !== 'string' ||
        (mode === 'generate'
          ? !input.trim() || input.length > 3000
          : !/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(input)) ||
        !['16:9', '9:16', '4:3', '3:4', '1:1'].includes(ratio)
      )
        return res.writeHead(400).end('{}')
      const abort = new AbortController()
      res.on('close', () => abort.abort())
      const result = await interact(
        key,
        mode,
        input,
        ratio,
        AbortSignal.any([abort.signal, AbortSignal.timeout(300000)]),
      )
      return res.end(JSON.stringify({ result }))
    } catch (err) {
      const message = /^(Gemini HTTP \d+|No layout returned|Insufficient image layers)/.test(err.message)
        ? err.message
        : 'Gemini request failed. Check connectivity and model access.'
      return res.writeHead(502).end(JSON.stringify({ error: message }))
    }
  }
  const type = types[extname(file)]
  if (!type || !/^\/[\w.-]+$/.test(file) || !['GET', 'HEAD'].includes(req.method))
    return res.writeHead(404).end()
  try {
    const bytes = await readFile(new URL('./studio' + file, import.meta.url))
    res
      .writeHead(200, {
        'Content-Type': type,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-cache',
        'Referrer-Policy': 'no-referrer',
      })
      .end(bytes)
  } catch {
    res.writeHead(404).end()
  }
}).listen(port, '127.0.0.1', () => console.log('Product UI Design  http://127.0.0.1:' + port))
