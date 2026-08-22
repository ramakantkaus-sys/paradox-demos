#!/usr/bin/env node
/**
 * Adds the shared module includes to every demo page, in dependency order.
 *
 * paradox-business.js must load first — booking, quote, map and analytics all read the
 * business object it builds. Order here is load order.
 *
 * Idempotent. Refuses to write if the <!--PARADOX:...--> marker count changes.
 * Skips the hub pages, which are navigation rather than a business.
 */
const fs = require('fs')
const path = require('path')

const REPO = path.resolve(__dirname, '..')
const MODULES = [
  'paradox-business.js',   // must be first
  'paradox-analytics.js',  // event bus the rest report to
  'paradox-booking.js',
  'paradox-quote.js',
  'paradox-map.js',
]

function walk(d) {
  let o = []
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (['.git', 'node_modules', 'src', 'assets', 'tools'].includes(e.name)) continue
    const p = path.join(d, e.name)
    if (e.isDirectory()) o.push(...walk(p))
    else if (e.name.endsWith('.html')) o.push(p)
  }
  return o
}

const isHub = (rel) => rel === 'index.html' || rel === '404.html' || /^[a-z]+\/index\.html$/.test(rel)
const markers = (s) => (s.match(/<!--PARADOX:[A-Z]+:(START|END)-->/g) || []).length

let changed = 0, skipped = 0
const problems = []

for (const file of walk(REPO)) {
  const rel = path.relative(REPO, file).split(path.sep).join('/')
  if (isHub(rel)) { skipped++; continue }

  const before = fs.readFileSync(file, 'utf8')
  const missing = MODULES.filter((m) => !before.includes('/' + m))
  if (!missing.length) { skipped++; continue }

  const i = before.lastIndexOf('</body>')
  if (i === -1) { problems.push(rel + ' (no </body>)'); continue }

  /**
   * Insert before </body>, and before the badge if present, so the business core is
   * defined by the time anything else runs.
   */
  const tags = missing.map((m) => '<script src="/' + m + '"></script>').join('\n') + '\n'
  const badgeAt = before.indexOf('<script src="/paradox-badge.js">')
  const at = badgeAt > -1 && badgeAt < i ? badgeAt : i
  const after = before.slice(0, at) + tags + before.slice(at)

  if (markers(after) !== markers(before)) { problems.push(rel + ' (MARKERS CHANGED)'); continue }
  fs.writeFileSync(file, after, 'utf8')
  changed++
}

console.log('pages updated : ' + changed)
console.log('skipped       : ' + skipped + '  (hubs, or already wired)')
if (problems.length) { console.log('PROBLEMS:'); problems.forEach((p) => console.log('  ' + p)) }

// confirm load order on a sample
const sample = walk(REPO).find((f) => f.includes('style3_bold_premium'))
if (sample) {
  const s = fs.readFileSync(sample, 'utf8')
  const order = MODULES.concat(['paradox-badge.js', 'chatbot.js'])
    .map((m) => ({ m, at: s.indexOf('/' + m) }))
    .filter((x) => x.at > -1).sort((a, b) => a.at - b.at).map((x) => x.m)
  console.log('\nload order on ' + path.basename(sample) + ':')
  order.forEach((m, i) => console.log('  ' + (i + 1) + '. ' + m))
}
