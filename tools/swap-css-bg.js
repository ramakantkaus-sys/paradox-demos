/**
 * Repoints CSS background-image url() references at the photos.
 * swap-to-photos.js only handles <img> tags; a few designs use CSS backgrounds,
 * which would have been left showing the old placeholder gradient.
 */
const fs = require('fs'), path = require('path')
const REPO = 'D:\\Desktop\\paradox-demos'
const IMG = path.join(REPO, 'assets', 'img')
const have = new Set(fs.readdirSync(IMG).filter((f) => f.endsWith('.webp')))

function walk(d) {
  let o = []
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (['.git', 'node_modules', 'src', 'assets', 'tools'].includes(e.name)) continue
    const p = path.join(d, e.name)
    if (e.isDirectory()) o.push(...walk(p)); else if (e.name.endsWith('.html')) o.push(p)
  }
  return o
}

const markers = (s) => (s.match(/<!--PARADOX:[A-Z]+:(START|END)-->/g) || []).length
let swapped = 0, files = 0, missing = []

for (const f of walk(REPO)) {
  const before = fs.readFileSync(f, 'utf8')
  const after = before.replace(/\/assets\/ph\/([^"')\s]+)\.svg/g, (full, base) => {
    const webp = base + '.webp'
    if (!have.has(webp)) { missing.push(webp); return full }
    swapped++
    return '/assets/img/' + webp
  })
  if (after === before) continue
  if (markers(after) !== markers(before)) { console.log('REFUSED (markers): ' + f); continue }
  fs.writeFileSync(f, after, 'utf8')
  files++
  console.log('  ' + path.relative(REPO, f).split(path.sep).join('/'))
}

console.log('\ncss url() references swapped : ' + swapped)
console.log('files changed                : ' + files)
if (missing.length) console.log('no photo for: ' + [...new Set(missing)].join(', '))
