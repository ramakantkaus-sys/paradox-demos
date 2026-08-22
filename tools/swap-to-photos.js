#!/usr/bin/env node
/**
 * Points <img> tags at the fetched photographs instead of the SVG placeholders.
 *
 * Also fixes two Core Web Vitals problems while it is in there:
 *   - explicit width/height, so the browser reserves space and the layout does not
 *     jump as images arrive (CLS)
 *   - loading="lazy" + decoding="async" below the fold, but eager +
 *     fetchpriority="high" on the first image, because lazy-loading the largest
 *     visible element delays LCP rather than helping it
 *
 * Idempotent. Refuses to write a file if the <!--PARADOX:...--> marker count changes.
 * An SVG with no matching .webp is left alone.
 */
const fs = require('fs')
const path = require('path')

const REPO = path.resolve(__dirname, '..')
const IMG_DIR = path.join(REPO, 'assets', 'img')

function walkHtml(d) {
  let o = []
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (['.git', 'node_modules', 'src', 'assets', 'tools'].includes(e.name)) continue
    const p = path.join(d, e.name)
    if (e.isDirectory()) o.push(...walkHtml(p))
    else if (e.name.endsWith('.html')) o.push(p)
  }
  return o
}

const have = new Set(fs.existsSync(IMG_DIR) ? fs.readdirSync(IMG_DIR).filter((f) => f.endsWith('.webp')) : [])
if (!have.size) { console.log('no photos in assets/img — run tools/fetch-images.js first'); process.exit(1) }

let filesChanged = 0, swapped = 0, left = 0
const markerCount = (s) => (s.match(/<!--PARADOX:[A-Z]+:(START|END)-->/g) || []).length

for (const file of walkHtml(REPO)) {
  const before = fs.readFileSync(file, 'utf8')
  let seenFirstImg = false

  const after = before.replace(/<img\b[^>]*>/gi, (tag) => {
    const m = tag.match(/src=["']\/assets\/ph\/([^"']+\.svg)["']/)
    if (!m) { if (/<img/i.test(tag)) seenFirstImg = true; return tag }

    const webp = m[1].replace(/\.svg$/, '.webp')
    if (!have.has(webp)) { left++; seenFirstImg = true; return tag }

    const dim = webp.match(/^(\d+)x(\d+)-/)
    const isFirst = !seenFirstImg
    seenFirstImg = true

    let out = tag.replace(m[0], 'src="/assets/img/' + webp + '"')

    if (dim && !/\swidth=/.test(out)) {
      out = out.replace(/<img\b/i, '<img width="' + dim[1] + '" height="' + dim[2] + '"')
    }
    if (!/\sloading=/.test(out)) {
      out = out.replace(/<img\b/i, '<img loading="' + (isFirst ? 'eager' : 'lazy') + '"')
    }
    if (!/\sdecoding=/.test(out)) {
      out = out.replace(/<img\b/i, '<img decoding="async"')
    }
    if (isFirst && !/fetchpriority=/i.test(out)) {
      out = out.replace(/<img\b/i, '<img fetchpriority="high"')
    }
    swapped++
    return out
  })

  if (after === before) continue
  if (markerCount(after) !== markerCount(before)) {
    console.log('REFUSED (markers changed): ' + path.relative(REPO, file))
    continue
  }
  fs.writeFileSync(file, after, 'utf8')
  filesChanged++
}

console.log('img tags repointed to photos : ' + swapped)
console.log('html files changed           : ' + filesChanged)
console.log('left on SVG (no photo yet)   : ' + left)
