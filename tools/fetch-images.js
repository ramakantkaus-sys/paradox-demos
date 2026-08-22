#!/usr/bin/env node
/**
 * Replaces generated SVG placeholders with real photographs from Pexels.
 *
 *   node tools/fetch-images.js --dry            show the query plan, call nothing
 *   node tools/fetch-images.js --only dental    one industry folder
 *   node tools/fetch-images.js                  everything
 *
 * Photographs rather than AI for most slots: no mangled hands or text, nothing to
 * disclose, and zero cost. The Pexels licence permits commercial use.
 *
 * Every image is cropped to the exact slot dimensions and written as WebP. That is
 * not cosmetic. Dropping full-resolution photos in would undo the page-speed work
 * that removed the runtime Tailwind CDN.
 *
 * Search results cache to tools/.pexels-cache.json so re-runs cost no quota
 * (the API allows 200 requests/hour).
 */
const fs = require('fs')
const path = require('path')
const https = require('https')
const sharp = require('sharp')
const dns = require('dns')
dns.setServers(['1.1.1.1', '8.8.8.8'])

const REPO = path.resolve(__dirname, '..')
const OUT_DIR = path.join(REPO, 'assets', 'img')
const CACHE = path.join(__dirname, '.pexels-cache.json')
const ENV = 'D:\\Desktop\\The Paradox\\theparadox\\.env.local'

const argv = process.argv.slice(2)
const DRY = argv.includes('--dry')
const ONLY = (() => { const i = argv.indexOf('--only'); return i > -1 ? argv[i + 1] : null })()

function apiKey() {
  const env = fs.readFileSync(ENV, 'utf8')
  const m = env.match(/^\s*PEXELS_API_KEY\s*=\s*(.+)$/m)
  if (!m) throw new Error('PEXELS_API_KEY not found in .env.local')
  return m[1].trim().replace(/^["']|["']$/g, '')
}

const { INDUSTRY, queryFor } = require('./image-queries')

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

const usage = new Map()
for (const f of walkHtml(REPO)) {
  const h = fs.readFileSync(f, 'utf8')
  for (const m of h.matchAll(/\/assets\/(?:ph|img)\/([^"')\s]+\.(?:svg|webp))/g)) {
    const key = m[1].replace(/\.webp$/, '.svg')
    if (!usage.has(key)) usage.set(key, new Set())
    usage.get(key).add(path.relative(REPO, f).split(path.sep).join('/'))
  }
}

const items = []
for (const [svg, pageSet] of usage) {
  const m = svg.match(/^(\d+)x(\d+)-[0-9a-f]{3,6}-[0-9a-f]{3,6}-(.+)\.svg$/)
  if (!m) continue
  const [, w, h, label] = m
  const firstPage = [...pageSet][0]
  const folder = firstPage.includes('/') ? firstPage.split('/')[0] : 'misc'
  items.push({
    svg, w: +w, h: +h, label, folder,
    query: queryFor(folder, label).query, source: queryFor(folder, label).source,
  })
}
items.sort((a, b) => a.folder.localeCompare(b.folder) || a.label.localeCompare(b.label))
// Ordinal within the query group, so slots sharing a query never pick the same photo.
const groups = new Map()
for (const it of items) {
  if (!groups.has(it.query)) groups.set(it.query, [])
  groups.get(it.query).push(it)
}
for (const list of groups.values()) {
  list.sort((a, b) => a.svg.localeCompare(b.svg))
  list.forEach((it, idx) => { it.ordinal = idx })
}

const selected = ONLY ? items.filter((i) => i.folder === ONLY) : items

if (DRY) {
  const byFolder = {}
  items.forEach((i) => { byFolder[i.folder] = (byFolder[i.folder] || 0) + 1 })
  console.log('placeholders total : ' + items.length)
  console.log('by folder          : ' + JSON.stringify(byFolder))
  if (ONLY) console.log('selected "' + ONLY + '"    : ' + selected.length)
  console.log('')
  const fb = selected.filter((i) => i.source === 'FALLBACK')
  console.log('industry-scoped : ' + selected.filter((i) => i.source === 'industry').length)
  console.log('shared          : ' + selected.filter((i) => i.source === 'shared').length)
  console.log('FALLBACK        : ' + fb.length + (fb.length ? '   <-- review these, mismatches hide here' : ''))
  if (fb.length) fb.forEach((i) => console.log('    ' + i.folder.padEnd(14) + i.label.padEnd(22) + '-> "' + i.query + '"'))
  console.log('')
  selected.slice(0, 30).forEach((i) =>
    console.log('  ' + i.folder.padEnd(14) + i.label.padEnd(22) + '-> "' + i.query + '"'))
  if (selected.length > 30) console.log('  ... +' + (selected.length - 30) + ' more')
  process.exit(0)
}

/**
 * Which of the search candidates a given slot uses.
 *
 * "dr" is referenced by 11 separate slots, "google-map" by 14. Always taking
 * photos[0] gave every doctor the same face, which is what made the pages feel
 * dead. Hashing the output filename spreads slots across the candidate list and
 * stays reproducible, so a re-run does not reshuffle every image.
 */
function candidateOrder(ordinal, count) {
  const start = ordinal % count
  return Array.from({ length: count }, (_, i) => (start + i) % count)
}

const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : {}
const KEY = apiKey()

const get = (url, headers) => new Promise((resolve) => {
  const u = new URL(url)
  const r = https.request({ host: u.host, path: u.pathname + u.search, timeout: 60000, headers: headers || {} },
    (res) => {
      if ([301, 302, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume(); return resolve(get(res.headers.location, headers))
      }
      const chunks = []
      res.on('data', (c) => chunks.push(c))
      res.on('end', () => resolve({ status: res.statusCode, buf: Buffer.concat(chunks) }))
    })
  r.on('error', (e) => resolve({ status: 0, buf: Buffer.from(e.code || 'err') }))
  r.on('timeout', () => { r.destroy(); resolve({ status: 0, buf: Buffer.from('timeout') }) })
  r.end()
})

async function search(query, wantLandscape) {
  const ck = query + '|' + (wantLandscape ? 'l' : 'p')
  if (cache[ck]) return cache[ck]
  const url = 'https://api.pexels.com/v1/search?query=' + encodeURIComponent(query) +
              '&per_page=15&orientation=' + (wantLandscape ? 'landscape' : 'portrait')
  const r = await get(url, { Authorization: KEY })
  if (r.status !== 200) { console.log('  search HTTP ' + r.status + ' for: ' + query); return null }
  const photos = JSON.parse(r.buf.toString()).photos || []
  if (!photos.length) return null
  cache[ck] = photos.map((p) => ({
    url: p.src.large2x || p.src.large || p.src.original,
    photographer: p.photographer, link: p.url,
  }))
  fs.writeFileSync(CACHE, JSON.stringify(cache, null, 2))
  return cache[ck]
}

;(async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true })
  const credits = []
  let done = 0, skipped = 0
  const failed = []

  for (const it of selected) {
    const outName = it.svg.replace(/\.svg$/, '.webp')
    const outPath = path.join(OUT_DIR, outName)
    if (fs.existsSync(outPath)) { skipped++; continue }

    const results = await search(it.query, it.w >= it.h)
    if (!results) { failed.push(it.label + '  (no results: ' + it.query + ')'); continue }

    let ok = false
    for (const ci of candidateOrder(it.ordinal || 0, results.length)) {
          const cand = results[ci]
      const img = await get(cand.url)
      if (img.status !== 200) continue
      try {
        await sharp(img.buf)
          .resize(it.w, it.h, { fit: 'cover', position: 'attention' })
          .webp({ quality: 78 })
          .toFile(outPath)
        credits.push([outName, it.folder, it.label, it.query, cand.photographer, cand.link].join('\t'))
        ok = true
        break
      } catch (e) { /* next candidate */ }
    }
    if (!ok) { failed.push(it.label + '  (all candidates failed)'); continue }

    done++
    const kb = (fs.statSync(outPath).size / 1024).toFixed(0)
    console.log('  ' + String(done).padStart(3) + '  ' + (it.w + 'x' + it.h).padEnd(10) +
                outName.padEnd(54) + kb + ' kB')
  }

  if (credits.length) {
    const cf = path.join(OUT_DIR, 'CREDITS.txt')
    const header = 'Photographs from Pexels (pexels.com). The Pexels licence permits commercial\n' +
                   'use; attribution is not required but is recorded here as good practice.\n\n'
    const prev = fs.existsSync(cf) ? fs.readFileSync(cf, 'utf8') : header
    fs.writeFileSync(cf, prev + credits.join('\n') + '\n', 'utf8')
  }

  console.log('\nwritten : ' + done + '   already present: ' + skipped + '   of ' + selected.length)
  if (failed.length) { console.log('failed  :'); failed.forEach((f) => console.log('    ' + f)) }
  console.log('\nNext: node tools/swap-to-photos.js')
})()
