import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { readFileSync, writeFileSync, copyFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
const root = fileURLToPath(new URL('../', import.meta.url))
for (const [sample, out] of [
  ['nami', 'review'],
  ['market', 'market'],
]) {
  const dir = mkdtempSync(join(tmpdir(), 'b2ui-demo-'))
  try {
    const src = join(root, 'examples', sample)
    for (const f of [
      'brief.json',
      ...(sample === 'market'
        ? ['A-wechat.png', 'B-wechat.png', 'C-wechat.png']
        : ['A-web.jpg', 'B-web.png', 'C-web.jpg']),
    ])
      copyFileSync(join(src, f), join(dir, f))
    execFileSync(process.execPath, [join(root, 'skills/product-ui-design/scripts/workflow.mjs'), 'board', dir])
    const html = readFileSync(join(dir, 'review.html'), 'utf8').replace(
      '<strong>Product UI Design</strong>',
      '<strong><a style="color:inherit;text-decoration:none" href="./index.html">← Product UI Design</a></strong>',
    )
    writeFileSync(join(root, 'studio', out + '.html'), html)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
