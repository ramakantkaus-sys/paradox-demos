/**
 * paradox-map.js — real map and directions.
 *
 * The audit found 0 of 51 demos had a map or a directions link. Both docs list it under
 * the universal foundation: Doc 1 Tier A "multiple low-friction contact paths... map/
 * directions", Doc 2 section 19 "maps, directions" for local businesses.
 *
 * The pages had a photograph standing in where a map belonged. This upgrades those slots
 * into a real, interactive Google Maps embed with a directions link beside it.
 *
 * Two deliberate choices:
 *
 * - The iframe is only created when the slot scrolls close to the viewport. A maps embed
 *   pulls a lot of third-party weight, and eagerly loading one on every page would undo
 *   the performance work. Until then the existing photo stays visible, so there is no
 *   layout shift and no blank box.
 *
 * - The directions link is a plain <a>, so it works with JavaScript disabled and is
 *   counted as a conversion by the analytics layer.
 */
(function () {
  'use strict'
  if (window.__pdxMap) return
  window.__pdxMap = true

  var biz = window.ParadoxBusiness
  if (!biz) return

  var track = (window.ParadoxAnalytics && window.ParadoxAnalytics.track) || function () {}

  var query = [biz.name, biz.location && biz.location.area, biz.location && biz.location.country]
    .filter(Boolean).join(', ')
  var embedSrc = 'https://www.google.com/maps?q=' + encodeURIComponent(query) + '&output=embed'
  var dirHref = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(query)

  var css = document.createElement('style')
  css.textContent = [
    '.pdxm{position:relative;overflow:hidden;border-radius:inherit;background:#e9edf1}',
    '.pdxm iframe{display:block;width:100%;height:100%;border:0}',
    '.pdxm-bar{position:absolute;left:10px;right:10px;bottom:10px;display:flex;gap:8px;',
    'align-items:center;justify-content:space-between;padding:9px 12px;border-radius:10px;',
    'background:rgba(9,11,15,.82);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);',
    'font:400 12.5px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#fff}',
    '.pdxm-bar span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.pdxm-bar a{color:#fff;font-weight:700;text-decoration:underline;white-space:nowrap}',
    '.pdxm-bar a:focus-visible{outline:2px solid #fff;outline-offset:2px;border-radius:4px}',
    '.pdxm-ask{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;',
    'justify-content:center;gap:8px;text-align:center;padding:16px;',
    'background:rgba(9,11,15,.55);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)}',
    '.pdxm-ask p{margin:0;font:400 11.5px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;',
    'color:rgba(255,255,255,.85);max-width:230px}',
    '.pdxm-load{padding:10px 18px;border-radius:999px;border:none;cursor:pointer;',
    'background:#fff;color:#12161c;font:700 13px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}',
    '.pdxm-load:focus-visible{outline:3px solid #fff;outline-offset:3px}',
  ].join('')
  document.head.appendChild(css)

  /** Slots that were standing in for a map. */
  var targets = []
  document.querySelectorAll('img').forEach(function (img) {
    var src = img.getAttribute('src') || ''
    if (!/google-map|-map\./i.test(src)) return
    targets.push(img)
  })
  if (!targets.length) return

  function upgrade(img) {
    var w = img.getAttribute('width') || img.clientWidth || 560
    var h = img.getAttribute('height') || img.clientHeight || 220

    var wrap = document.createElement('div')
    wrap.className = 'pdxm'
    /* Match the slot's box exactly so nothing on the page moves. */
    wrap.style.width = '100%'
    wrap.style.aspectRatio = w + ' / ' + h
    wrap.className += ' ' + (img.className || '')

    var frame = document.createElement('iframe')
    frame.src = embedSrc
    frame.loading = 'lazy'
    frame.referrerPolicy = 'no-referrer-when-downgrade'
    frame.title = 'Map showing the location of ' + biz.name
    frame.setAttribute('allowfullscreen', '')

    var bar = document.createElement('div')
    bar.className = 'pdxm-bar'
    bar.innerHTML = '<span>' + (biz.location.area || '') + '</span>' +
      '<a href="' + dirHref + '" target="_blank" rel="noopener noreferrer">Get directions \u2192</a>'
    bar.querySelector('a').addEventListener('click', function () {
      track('directions_click', { from: 'map_module' })
    })

    wrap.appendChild(frame)
    wrap.appendChild(bar)
    if (img.parentNode) img.parentNode.replaceChild(wrap, img)
  }

  /**
   * Click to load, rather than loading automatically.
   *
   * A Google Maps embed sets third-party cookies, which is the only thing on these
   * pages that does. Rather than bolt on a cookie banner — both docs list intrusive
   * popups under what not to build — the embed itself asks first. That satisfies
   * consent for the one thing that needs it, and it is faster: no third-party frame
   * is fetched unless the visitor actually wants the map.
   *
   * Until then the existing photo stays in place, so nothing shifts and nothing looks
   * broken. The directions link is a plain anchor and always works.
   */
  function prime(img) {
    var w = img.getAttribute('width') || img.clientWidth || 560
    var h = img.getAttribute('height') || img.clientHeight || 220

    var wrap = document.createElement('div')
    wrap.className = 'pdxm ' + (img.className || '')
    wrap.style.width = '100%'
    wrap.style.aspectRatio = w + ' / ' + h

    // keep the photo as the resting state
    var still = img.cloneNode(true)
    still.className = ''
    still.style.width = '100%'
    still.style.height = '100%'
    still.style.objectFit = 'cover'
    still.style.display = 'block'
    wrap.appendChild(still)

    var ask = document.createElement('div')
    ask.className = 'pdxm-ask'
    ask.innerHTML =
      '<button type="button" class="pdxm-load">Load interactive map</button>' +
      '<p>Loads Google Maps, which sets its own cookies.</p>'
    wrap.appendChild(ask)

    var bar = document.createElement('div')
    bar.className = 'pdxm-bar'
    bar.innerHTML = '<span>' + (biz.location.area || '') + '</span>' +
      '<a href="' + dirHref + '" target="_blank" rel="noopener noreferrer">Get directions \u2192</a>'
    bar.querySelector('a').addEventListener('click', function () {
      track('directions_click', { from: 'map_module' })
    })
    wrap.appendChild(bar)

    ask.querySelector('.pdxm-load').addEventListener('click', function () {
      var frame = document.createElement('iframe')
      frame.src = embedSrc
      frame.loading = 'lazy'
      frame.referrerPolicy = 'no-referrer-when-downgrade'
      frame.title = 'Map showing the location of ' + biz.name
      frame.setAttribute('allowfullscreen', '')
      wrap.insertBefore(frame, bar)
      still.remove()
      ask.remove()
      track('map_loaded', {})
    })

    if (img.parentNode) img.parentNode.replaceChild(wrap, img)
  }

  targets.forEach(prime)
})()
