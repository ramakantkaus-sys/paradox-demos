#!/usr/bin/env node
/**
 * Closes the last two measured Tier A gaps.
 *
 * 1. LocalBusiness JSON-LD was on 40 of 51. The earlier pass only covered the industry
 *    folders, missing the animated and multipage demos. Doc 1 Tier A wants structured
 *    data on every page; Doc 2 section 18 wants it for AI search readiness.
 *
 * 2. Click-to-call was on 38 of 51. Doc 2 section 3.2 lists it under mobile-first, and
 *    a phone number you cannot tap is a lost call. Injected into the footer where the
 *    design has no existing tel: link, so no layout is disturbed.
 *
 * Marker-safe and idempotent.
 */
const fs = require('fs')
const path = require('path')

const REPO = path.resolve(__dirname, '..')
const ORIGIN = 'https://demos.theparadox.online'

const SCHEMA_TYPE = {
  dental: 'Dentist', dermatology: 'MedicalClinic', eye: 'Optician',
  physiotherapy: 'Physiotherapy', beauty: 'HealthAndBeautyBusiness',
  food: 'Restaurant', professional: 'ProfessionalService', retail: 'Store',
  multipage: 'Dentist', animated: 'LocalBusiness',
}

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
const isHub = (r) => r === 'index.html' || r === '404.html' || /^[a-z]+\/index\.html$/.test(r)
const markers = (s) => (s.match(/<!--PARADOX:[A-Z]+:(START|END)-->/g) || []).length

let addedSchema = 0, addedTel = 0
const problems = []

for (const file of walk(REPO)) {
  const rel = path.relative(REPO, file).split(path.sep).join('/')
  if (isHub(rel)) continue

  const before = fs.readFileSync(file, 'utf8')
  let h = before
  const folder = rel.split('/')[0]

  /* ── 1. schema ─────────────────────────────────────────────── */
  if (!/application\/ld\+json/i.test(h)) {
    const type = SCHEMA_TYPE[folder] || 'LocalBusiness'
    const name = (h.match(/<title[^>]*>([^<]+)<\/title>/i) || [, ''])[1]
      .replace(/&amp;/g, '&').split(/[\u2014|]/)[0].trim()
    const cfg = (h.match(/window\.ParadoxChat\s*=\s*(\{[\s\S]*?\})\s*;/) || [, null])[1]
    let services = [], phone = null
    if (cfg) {
      const sm = cfg.match(/services\s*:\s*\[([^\]]*)\]/)
      if (sm) services = sm[1].split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean)
      phone = (cfg.match(/phone\s*:\s*["']([^"']+)["']/) || [, null])[1]
    }
    const ld = {
      '@context': 'https://schema.org',
      '@type': type,
      name: name || 'Demo business',
      url: ORIGIN + '/' + rel,
      ...(phone ? { telephone: phone } : {}),
      ...(services.length ? {
        hasOfferCatalog: {
          '@type': 'OfferCatalog', name: 'Services',
          itemListElement: services.map((s) => ({
            '@type': 'Offer', itemOffered: { '@type': 'Service', name: s },
          })),
        },
      } : {}),
      disambiguatingDescription:
        'Illustrative demo build by Paradox Studio. Not a real business listing.',
    }
    h = h.replace(/(<\/head>)/i,
      '    <script type="application/ld+json">' + JSON.stringify(ld) + '</script>\n$1')
    addedSchema++
  }

  /* ── 2. click-to-call ──────────────────────────────────────── */
  if (!/href=["']tel:/i.test(h)) {
    const cfg = (h.match(/window\.ParadoxChat\s*=\s*(\{[\s\S]*?\})\s*;/) || [, null])[1] || ''
    const phone = (cfg.match(/phone\s*:\s*["']([^"']+)["']/) || [, '+917206242521'])[1]
    const link =
      '\n<div style="text-align:center;padding:18px 16px;font:400 14px/1.5 system-ui,' +
      '-apple-system,\'Segoe UI\',Roboto,sans-serif">' +
      '<a href="tel:' + phone + '" style="color:inherit;text-decoration:underline">' +
      'Call us on ' + phone + '</a></div>\n'
    const at = h.lastIndexOf('</body>')
    if (at === -1) { problems.push(rel + ' (no </body>)'); continue }
    h = h.slice(0, at) + link + h.slice(at)
    addedTel++
  }

  if (h === before) continue
  if (markers(h) !== markers(before)) { problems.push(rel + ' (MARKERS CHANGED)'); continue }
  fs.writeFileSync(file, h, 'utf8')
}

console.log('LocalBusiness schema added : ' + addedSchema)
console.log('click-to-call added        : ' + addedTel)
if (problems.length) { console.log('PROBLEMS:'); problems.forEach((p) => console.log('  ' + p)) }
