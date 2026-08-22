/**
 * paradox-badge.js — demo attribution + WhatsApp, injected at runtime.
 *
 * Why this exists rather than editing 61 layouts by hand:
 *   - 41 demo pages carried no Paradox Studio attribution at all, including the
 *     dental designs most likely to be forwarded to a prospect.
 *   - 13 pages had no WhatsApp link, so someone who liked the demo had no way
 *     to make contact from it.
 * One shared file fixes both without touching a single existing layout, and
 * without any risk to the <!--PARADOX:...--> personalisation markers.
 *
 * REMOVE THE <script> INCLUDE WHEN DELIVERING A PERSONALISED SITE TO A CLIENT.
 * The badge deliberately says "Demo" — it is for the showcase, not the live site.
 *
 * Positioning: the chat FAB owns bottom-right, so this takes bottom-left. Several
 * designs have a mobile-only sticky CTA bar pinned to bottom-0; on narrow screens
 * we detect it and stay out of the way rather than covering the client's CTA.
 */
(function () {
  'use strict'

  if (window.__paradoxBadge) return
  window.__paradoxBadge = true

  var cfg = window.ParadoxChat || {}
  var phone = String(cfg.whatsapp || '917206242521').replace(/[^0-9]/g, '')
  var accent = cfg.color || '#6ee7f7'
  var studio = 'https://theparadox.online/services/websites?ref=demo'
  var waText = encodeURIComponent(
    'Hi — I was looking at the ' + (cfg.name ? cfg.name + ' ' : '') + 'demo and would like one for my business.'
  )

  var css = document.createElement('style')
  css.textContent = [
    '.pdxb{position:fixed;left:16px;bottom:16px;z-index:9998;display:flex;align-items:center;gap:8px;',
    'padding:7px 12px 7px 10px;border-radius:999px;background:rgba(9,11,15,.82);',
    '-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);',
    'border:1px solid rgba(255,255,255,.14);box-shadow:0 6px 22px rgba(0,0,0,.32);',
    'font:500 11.5px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;',
    'letter-spacing:.02em;transition:opacity .2s ease,transform .2s ease;opacity:.82}',
    '.pdxb:hover{opacity:1;transform:translateY(-1px)}',
    '.pdxb-dot{width:6px;height:6px;border-radius:50%;flex:0 0 auto}',
    '.pdxb a{color:#fff;text-decoration:none;white-space:nowrap}',
    '.pdxb a:focus-visible{outline:2px solid #fff;outline-offset:2px;border-radius:4px}',
    '.pdxb-sep{width:1px;height:12px;background:rgba(255,255,255,.2);flex:0 0 auto}',
    '.pdxb-tag{color:rgba(255,255,255,.55)}',
    '.pdxb-wa{color:#fff;font-weight:600}',
    '@media (max-width:520px){.pdxb-tag{display:none}}',
    '.pdxb[hidden]{display:none}',
  ].join('')
  document.head.appendChild(css)

  var el = document.createElement('div')
  el.className = 'pdxb'
  el.innerHTML =
    '<span class="pdxb-dot" style="background:' + accent + '"></span>' +
    '<span class="pdxb-tag">Demo</span>' +
    '<a href="' + studio + '" target="_blank" rel="noopener noreferrer">Paradox&nbsp;Studio</a>' +
    '<span class="pdxb-sep"></span>' +
    '<a class="pdxb-wa" href="https://wa.me/' + phone + '?text=' + waText + '"' +
    ' target="_blank" rel="noopener noreferrer" aria-label="Enquire on WhatsApp">Get&nbsp;this&nbsp;site</a>'

  function place() {
    // Stay clear of any mobile-only sticky bar pinned to the bottom of the viewport.
    if (window.innerWidth > 767) { el.hidden = false; el.style.bottom = '16px'; return }
    var clash = 0
    var nodes = document.body.querySelectorAll('div,nav,footer,section,a')
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i]
      if (n === el || el.contains(n)) continue
      var s = window.getComputedStyle(n)
      if (s.position !== 'fixed' || s.display === 'none' || s.visibility === 'hidden') continue
      var r = n.getBoundingClientRect()
      if (r.height === 0 || r.width < window.innerWidth * 0.6) continue
      if (Math.abs(r.bottom - window.innerHeight) < 4) clash = Math.max(clash, r.height)
    }
    if (clash) { el.hidden = true } else { el.hidden = false; el.style.bottom = '16px' }
  }

  function init() {
    document.body.appendChild(el)
    place()
    var t
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(place, 150) }, { passive: true })
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
  else init()
})()
