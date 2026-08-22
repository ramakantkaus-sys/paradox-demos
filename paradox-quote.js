/**
 * paradox-quote.js — the instant estimate tool.
 *
 * Doc 1 Tier B: quote calculators "turn 'contact us for pricing' into an interactive
 * tool that simultaneously qualifies and captures the lead... genuinely one of the
 * highest-ROI, most underused features". Doc 2 section 4.3 gives the shape:
 *
 *   choose service + options  ->  "Estimated range: X to Y"  ->  request precise quote
 *
 * Two rules taken straight from the docs and enforced here:
 *
 * 1. Doc 2 section 4.3: "the estimate should clearly be labeled as an estimate when
 *    not final". The range is labelled an estimate in three places and the CTA asks
 *    for a firm quote rather than implying the number is one.
 *
 * 2. The figures come from ParadoxBusiness, which marks its bands as illustrative demo
 *    values. Nothing invents a price for a real business. On delivery the client's real
 *    bands replace one object.
 *
 * Renders as a floating pill that opens a panel, so it needs no page markup. Sits above
 * the mobile sticky bar and clear of the chat FAB and studio badge.
 */
(function () {
  'use strict'
  if (window.__pdxQuote) return
  window.__pdxQuote = true

  var biz = window.ParadoxBusiness
  if (!biz || !biz.services || biz.services.length < 2) return

  var track = (window.ParadoxAnalytics && window.ParadoxAnalytics.track) || function () {}
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  var opened = false

  /* Option multipliers. Deliberately coarse: an estimate that looks precise is a lie. */
  var SCALE = [
    { label: 'Just the basics', mult: 1.0 },
    { label: 'Standard', mult: 1.35 },
    { label: 'The full works', mult: 1.9 },
  ]
  var URGENCY = [
    { label: 'Whenever suits', mult: 1.0 },
    { label: 'Within a fortnight', mult: 1.05 },
    { label: 'As soon as possible', mult: 1.12 },
  ]

  var css = document.createElement('style')
  css.textContent = [
    '.pdxq-fab{position:fixed;right:20px;bottom:92px;z-index:9997;display:flex;align-items:center;',
    'gap:8px;padding:11px 16px;border-radius:999px;border:none;cursor:pointer;',
    'background:var(--pdxq-accent);color:#fff;box-shadow:0 8px 26px rgba(0,0,0,.28);',
    'font:700 13.5px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}',
    '.pdxq-fab:focus-visible{outline:3px solid #fff;outline-offset:2px}',
    '@media(max-width:768px){.pdxq-fab{bottom:148px;right:16px}}',
    '.pdxq-fab[hidden]{display:none}',
    '.pdxq-panel{position:fixed;right:20px;bottom:92px;z-index:9998;width:340px;',
    'max-width:calc(100vw - 32px);max-height:76vh;overflow:auto;background:#fff;color:#12161c;',
    'border-radius:18px;box-shadow:0 22px 60px rgba(0,0,0,.34);',
    'font:400 14.5px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}',
    reduce ? '' : '.pdxq-panel{animation:pdxqIn .18s ease-out}@keyframes pdxqIn{from{transform:translateY(8px);opacity:0}}',
    '@media(max-width:768px){.pdxq-panel{bottom:148px;right:16px}}',
    '.pdxq-panel[hidden]{display:none}',
    '.pdxq-hd{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:18px 18px 0}',
    '.pdxq-hd h2{margin:0;font-size:17px;font-weight:700}',
    '.pdxq-hd p{margin:3px 0 0;font-size:12.5px;color:#5b6472}',
    '.pdxq-x{background:none;border:none;font-size:24px;line-height:1;cursor:pointer;color:#5b6472;border-radius:6px}',
    '.pdxq-x:focus-visible{outline:2px solid var(--pdxq-accent);outline-offset:2px}',
    '.pdxq-bd{padding:14px 18px 18px}',
    '.pdxq-f{display:block;margin:0 0 12px}',
    '.pdxq-f > span{display:block;font-size:12.5px;font-weight:600;margin-bottom:5px}',
    '.pdxq-f select{width:100%;box-sizing:border-box;padding:10px 11px;border:1px solid #cfd6de;',
    'border-radius:10px;font:inherit;background:#fff}',
    '.pdxq-f select:focus{outline:none;border-color:var(--pdxq-accent);',
    'box-shadow:0 0 0 3px color-mix(in srgb,var(--pdxq-accent) 22%,transparent)}',
    '.pdxq-out{background:#f5f7f9;border-radius:12px;padding:14px;text-align:center;margin:4px 0 12px}',
    '.pdxq-out .lab{font-size:11.5px;letter-spacing:.09em;text-transform:uppercase;color:#5b6472}',
    '.pdxq-out .val{font-size:24px;font-weight:800;margin:5px 0 3px;font-variant-numeric:tabular-nums}',
    '.pdxq-out .basis{font-size:12px;color:#5b6472}',
    '.pdxq-cta{display:block;width:100%;box-sizing:border-box;padding:12px;border-radius:10px;',
    'border:none;background:var(--pdxq-accent);color:#fff;font:700 14.5px/1 inherit;',
    'text-align:center;text-decoration:none;cursor:pointer}',
    '.pdxq-cta:focus-visible{outline:2px solid #12161c;outline-offset:2px}',
    '.pdxq-note{font-size:11.5px;color:#5b6472;margin:11px 0 0;line-height:1.5}',
  ].join('')
  document.head.appendChild(css)
  document.documentElement.style.setProperty('--pdxq-accent', biz.colour)

  var fab = document.createElement('button')
  fab.type = 'button'
  fab.className = 'pdxq-fab'
  fab.setAttribute('aria-expanded', 'false')
  fab.innerHTML = '<span aria-hidden="true">\u20b9</span> Instant estimate'

  var panel = document.createElement('div')
  panel.className = 'pdxq-panel'
  panel.hidden = true
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-modal', 'false')
  panel.setAttribute('aria-labelledby', 'pdxq-title')

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    })
  }
  var opts = function (arr) {
    return arr.map(function (o, i) { return '<option value="' + i + '">' + esc(o.label) + '</option>' }).join('')
  }

  panel.innerHTML =
    '<div class="pdxq-hd">' +
      '<div><h2 id="pdxq-title">What will it cost?</h2>' +
      '<p>An indicative range in about ten seconds.</p></div>' +
      '<button class="pdxq-x" type="button" aria-label="Close estimate">\u00d7</button>' +
    '</div>' +
    '<div class="pdxq-bd">' +
      '<label class="pdxq-f"><span>What are you after?</span><select id="pdxq-svc">' +
        biz.services.map(function (s, i) { return '<option value="' + i + '">' + esc(s.name) + '</option>' }).join('') +
      '</select></label>' +
      '<label class="pdxq-f"><span>How much of it?</span><select id="pdxq-scale">' + opts(SCALE) + '</select></label>' +
      '<label class="pdxq-f"><span>How soon?</span><select id="pdxq-urg">' + opts(URGENCY) + '</select></label>' +
      '<div class="pdxq-out" aria-live="polite">' +
        '<div class="lab">Estimated range</div>' +
        '<div class="val" id="pdxq-val">\u2014</div>' +
        '<div class="basis" id="pdxq-basis"></div>' +
      '</div>' +
      '<a class="pdxq-cta" id="pdxq-cta" href="#" target="_blank" rel="noopener noreferrer">' +
        'Get a firm quote</a>' +
      '<p class="pdxq-note">This is an estimate, not a quote. Your actual price depends on ' +
      'what we find at the first visit \u2014 we will put it in writing before any work starts.</p>' +
    '</div>'

  document.body.appendChild(fab)
  document.body.appendChild(panel)

  var elSvc = panel.querySelector('#pdxq-svc')
  var elScale = panel.querySelector('#pdxq-scale')
  var elUrg = panel.querySelector('#pdxq-urg')
  var elVal = panel.querySelector('#pdxq-val')
  var elBasis = panel.querySelector('#pdxq-basis')
  var elCta = panel.querySelector('#pdxq-cta')

  function recalc() {
    var s = biz.services[+elSvc.value] || biz.services[0]
    var m = SCALE[+elScale.value].mult * URGENCY[+elUrg.value].mult
    /* Round hard, to 100s. A precise-looking estimate implies certainty we do not have. */
    var lo = Math.round((s.low * m) / 100) * 100
    var hi = Math.round((s.high * m) / 100) * 100
    elVal.textContent = biz.money(lo) + ' \u2013 ' + biz.money(hi)
    elBasis.textContent = biz.priceBasis + ' \u00b7 indicative only'

    var msg = 'Hi ' + biz.name + ', I used the estimate tool on your site.\n\n' +
      'Service: ' + s.name + '\n' +
      'Scope: ' + SCALE[+elScale.value].label + '\n' +
      'Timing: ' + URGENCY[+elUrg.value].label + '\n' +
      'It showed ' + biz.money(lo) + ' to ' + biz.money(hi) + '.\n\n' +
      'Could you give me a firm quote?'
    elCta.href = biz.waLink(msg)
  }

  ;[elSvc, elScale, elUrg].forEach(function (el) {
    el.addEventListener('change', function () {
      recalc()
      track('quote_adjusted', { service: biz.services[+elSvc.value].name })
    })
  })

  elCta.addEventListener('click', function () {
    track('quote_completed', {
      service: biz.services[+elSvc.value].name,
      scope: SCALE[+elScale.value].label,
      urgency: URGENCY[+elUrg.value].label,
    })
  })

  function toggle(show) {
    opened = show === undefined ? !opened : show
    panel.hidden = !opened
    fab.hidden = opened
    fab.setAttribute('aria-expanded', String(opened))
    if (opened) {
      recalc()
      track('quote_opened', {})
      elSvc.focus()
    } else {
      fab.focus()
    }
  }

  fab.addEventListener('click', function () { toggle(true) })
  panel.querySelector('.pdxq-x').addEventListener('click', function () { toggle(false) })
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && opened) toggle(false)
  })

  /* Any existing "get a quote" style button on the page opens this instead. */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('a,button')
    if (!el || el.closest('.pdxq-panel') || el === fab) return
    var href = (el.getAttribute('href') || '').toLowerCase()
    if (href.indexOf('tel:') === 0 || href.indexOf('wa.me') > -1) return
    if (!/get a quote|request a quote|estimate|pricing|how much/i.test(el.textContent || '')) return
    e.preventDefault()
    toggle(true)
  }, true)

  window.ParadoxQuote = { open: function () { toggle(true) }, close: function () { toggle(false) } }
})()
