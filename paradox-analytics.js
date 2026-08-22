/**
 * paradox-analytics.js — first-party business event layer.
 *
 * Doc 1 Tier A asks for conversion events, not just traffic. Doc 2 section 3.9 is
 * explicit: "Do not stop at traffic analytics" — track CTA clicks, forms, calls,
 * WhatsApp clicks, bookings. Doc 2 section 14 wants the funnel, and section 37 says
 * report "we recovered 17 enquiries", never "your chatbot had 1,800 conversations".
 *
 * So this counts the things that turn into money and nothing else. No third-party
 * script, no cookies, no identifiers — which keeps the page fast and keeps the
 * consent story simple (Doc 2 section 25).
 *
 * Events are pushed to window.dataLayer so a real GA4 or server endpoint can pick
 * them up on a live client site without touching any page markup.
 *
 * Auto-instruments by scanning the DOM, because asking 51 demos to hand-tag every
 * button would guarantee gaps.
 */
(function () {
  'use strict'
  if (window.__pdxAnalytics) return
  window.__pdxAnalytics = true

  var biz = window.ParadoxBusiness || {}
  window.dataLayer = window.dataLayer || []

  var session = {
    started: Date.now(),
    events: [],
    deepestScroll: 0,
  }

  function track(name, detail) {
    var ev = {
      event: name,
      business: biz.name || null,
      industry: biz.industry || null,
      page: location.pathname,
      at: new Date().toISOString(),
      detail: detail || {},
    }
    session.events.push(ev)
    window.dataLayer.push(ev)
    // Visible in the console so a prospect can watch it work during a demo.
    if (window.PARADOX_DEBUG) console.log('[paradox]', name, detail || '')
    return ev
  }

  /* ── what kind of conversion is this element? ───────────────── */
  function classify(el) {
    var a = el.closest('a,button')
    if (!a) return null
    var href = (a.getAttribute('href') || '').toLowerCase()
    var text = (a.textContent || '').trim().toLowerCase()

    if (href.indexOf('tel:') === 0) return { name: 'call_click', detail: { number: href.slice(4) } }
    if (href.indexOf('wa.me') > -1 || href.indexOf('whatsapp') > -1) return { name: 'whatsapp_click', detail: {} }
    if (href.indexOf('mailto:') === 0) return { name: 'email_click', detail: {} }
    if (href.indexOf('maps.google') > -1 || href.indexOf('google.com/maps') > -1) {
      return { name: 'directions_click', detail: {} }
    }
    if (/book|appointment|schedule|reserve|table/.test(text)) return { name: 'booking_intent', detail: { label: text.slice(0, 40) } }
    if (/quote|estimate|price|cost/.test(text)) return { name: 'quote_intent', detail: { label: text.slice(0, 40) } }
    if (a.tagName === 'A' && href && href.charAt(0) !== '#') return null   // ordinary navigation
    return null
  }

  document.addEventListener('click', function (e) {
    var hit = classify(e.target)
    if (hit) track(hit.name, hit.detail)
  }, { passive: true, capture: true })

  /* Form submissions are leads, so they are counted separately from clicks. */
  document.addEventListener('submit', function (e) {
    var form = e.target
    if (!form || form.tagName !== 'FORM') return
    var fields = form.querySelectorAll('input,select,textarea').length
    track('lead_submitted', {
      formId: form.id || form.getAttribute('name') || 'unnamed',
      fields: fields,
    })
  }, { capture: true })

  /**
   * Engagement depth. Doc 2 section 14 puts "Engaged" between Visitors and Leads,
   * and a scroll milestone is the cheapest honest proxy for it.
   */
  var milestones = [25, 50, 75, 100]
  var fired = {}
  function onScroll() {
    var h = document.documentElement
    var pct = Math.min(100, Math.round(((h.scrollTop + window.innerHeight) / h.scrollHeight) * 100))
    if (pct > session.deepestScroll) session.deepestScroll = pct
    milestones.forEach(function (m) {
      if (pct >= m && !fired[m]) { fired[m] = true; track('scroll_depth', { percent: m }) }
    })
  }
  window.addEventListener('scroll', onScroll, { passive: true })

  track('page_view', { title: document.title })

  /* One summary on exit, which is the shape a Revenue Command Center would consume. */
  window.addEventListener('pagehide', function () {
    var counts = {}
    session.events.forEach(function (e) { counts[e.event] = (counts[e.event] || 0) + 1 })
    var conversions = (counts.call_click || 0) + (counts.whatsapp_click || 0) +
                      (counts.lead_submitted || 0) + (counts.booking_started || 0) +
                      (counts.quote_completed || 0)
    window.dataLayer.push({
      event: 'session_summary',
      seconds: Math.round((Date.now() - session.started) / 1000),
      deepestScroll: session.deepestScroll,
      conversions: conversions,
      counts: counts,
    })
  })

  /* Public API so the booking and quote modules report through one place. */
  window.ParadoxAnalytics = {
    track: track,
    summary: function () {
      var counts = {}
      session.events.forEach(function (e) { counts[e.event] = (counts[e.event] || 0) + 1 })
      return { seconds: Math.round((Date.now() - session.started) / 1000),
               deepestScroll: session.deepestScroll, counts: counts }
    },
  }
})()
