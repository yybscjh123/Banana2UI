// Evaluate this expression inside a trusted rendered page. It reads layout only.
;(() => {
  const root = document.documentElement
  const warnings = []
  const styles = new Map()
  const elements = document.body.querySelectorAll('*')
  const issues = (el, issue) => {
    if (warnings.length < 100) warnings.push({ tag: el.localName, id: el.id, issue })
  }
  const rgb = (value) => (/^rgb\([\d, ]+\)$/.test(value) ? value.match(/\d+/g).map(Number) : null)
  const luminance = (c) =>
    c
      .map((v) => v / 255)
      .reduce(
        (n, v, i) =>
          n +
          [0.2126, 0.7152, 0.0722][i] * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
        0,
      )
  function contrast(el, s) {
    const ink = rgb(s.color)
    if (!ink) return
    for (let p = el; p; p = p.parentElement) {
      const t = getComputedStyle(p)
      if (t.backgroundImage !== 'none' || t.opacity !== '1' || t.mixBlendMode !== 'normal') return
      if (t.backgroundColor === 'rgba(0, 0, 0, 0)') continue
      const bg = rgb(t.backgroundColor)
      if (!bg) return
      const a = luminance(ink),
        b = luminance(bg)
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      const size = parseFloat(s.fontSize)
      if (ratio < (size >= 24 || (size >= 18.67 && parseInt(s.fontWeight) >= 700) ? 3 : 4.5))
        issues(el, 'Check text contrast ' + ratio.toFixed(2))
      return
    }
  }
  for (const el of Array.from(elements).slice(0, 5000)) {
    const s = getComputedStyle(el),
      r = el.getBoundingClientRect()
    if (!r.width || !r.height || s.visibility === 'hidden' || s.opacity === '0') continue
    if (el.matches('img') && (!el.complete || !el.naturalWidth)) issues(el, 'Image unavailable')
    if (el.matches('img:not([alt])')) issues(el, 'Missing alt')
    if (el.matches('button,a[href],input,select,textarea,[role=button]')) {
      if (Math.min(r.width, r.height) < 44) issues(el, 'Review hit area and spacing')
      if (
        !el.textContent.trim() &&
        !el.labels?.length &&
        !el.getAttribute('aria-label') &&
        !el.hasAttribute('aria-labelledby') &&
        !el.querySelector('img[alt]:not([alt=""])')
      )
        issues(el, 'Check accessible name')
    }
    if (Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim())) {
      const key = [
        s.fontFamily.split(',')[0],
        s.fontSize,
        s.lineHeight,
        s.fontWeight,
        s.color,
      ].join(' / ')
      styles.set(key, (styles.get(key) || 0) + 1)
      if (
        el.scrollWidth > el.clientWidth + 2 &&
        el.clientWidth &&
        ['hidden', 'clip'].includes(s.overflowX)
      )
        issues(el, 'Inspect clipped text')
      contrast(el, s)
    }
  }
  return {
    width: root.clientWidth,
    overflow: Math.max(0, root.scrollWidth - root.clientWidth),
    styles: [...styles].sort((a, b) => b[1] - a[1]).slice(0, 12),
    warnings,
    truncated: elements.length > 5000 || warnings.length >= 100,
  }
})()
