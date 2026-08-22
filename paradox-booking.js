/**
 * paradox-booking.js — the booking flow.
 *
 * Doc 1 Tier B lists online booking first and calls it "expected by customers for any
 * appointment-based business". Doc 2 section 4.4 gives the sequence:
 *   Service -> Date -> Availability -> Details -> Confirmation
 *
 * This implements that sequence honestly. There is no real calendar behind a static
 * demo, so it does NOT pretend to hold a slot. It collects a preferred service, date
 * and time, then hands a complete, pre-written enquiry to WhatsApp — which is the
 * channel Doc 1 singles out as decisive in India. The confirmation screen says exactly
 * that, rather than implying a booking is confirmed.
 *
 * Accessibility, because Doc 2 section 24 asks for WCAG 2.2 AA as engineering:
 *   - role="dialog" aria-modal, labelled by its heading
 *   - focus moves in on open and returns to the trigger on close
 *   - focus is trapped while open, Escape closes
 *   - every control has a real <label>, not a placeholder
 *   - respects prefers-reduced-motion
 *
 * Opens from any existing "Book" button on the page. Nothing to add per page.
 */
(function () {
  'use strict'
  if (window.__pdxBooking) return
  window.__pdxBooking = true

  var biz = window.ParadoxBusiness
  if (!biz || !biz.takesAppointments) return

  var track = (window.ParadoxAnalytics && window.ParadoxAnalytics.track) || function () {}
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  var lastTrigger = null
  var step = 1
  var picked = { service: '', date: '', time: '', name: '', phone: '', notes: '' }

  /* ── styles ─────────────────────────────────────────────────── */
  var css = document.createElement('style')
  css.textContent = [
    '.pdxb-ov{position:fixed;inset:0;z-index:10000;background:rgba(8,10,14,.72);',
    '-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);display:flex;',
    'align-items:center;justify-content:center;padding:16px}',
    '.pdxb-ov[hidden]{display:none}',
    '.pdxb-card{background:#fff;color:#12161c;width:100%;max-width:460px;max-height:92vh;',
    'overflow:auto;border-radius:18px;box-shadow:0 24px 70px rgba(0,0,0,.4);',
    'font:400 15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}',
    reduce ? '' : '.pdxb-card{animation:pdxbIn .18s ease-out}@keyframes pdxbIn{from{transform:translateY(10px);opacity:0}}',
    '.pdxb-hd{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;',
    'padding:20px 20px 0}',
    '.pdxb-hd h2{margin:0;font-size:19px;font-weight:700;line-height:1.25}',
    '.pdxb-sub{margin:4px 0 0;font-size:13px;color:#5b6472}',
    '.pdxb-x{background:none;border:none;font-size:26px;line-height:1;cursor:pointer;',
    'color:#5b6472;padding:0 4px;border-radius:6px}',
    '.pdxb-x:focus-visible{outline:2px solid var(--pdxb-accent);outline-offset:2px}',
    '.pdxb-steps{display:flex;gap:6px;padding:16px 20px 0}',
    '.pdxb-dot{height:3px;flex:1;border-radius:2px;background:#e3e7ec}',
    '.pdxb-dot.on{background:var(--pdxb-accent)}',
    '.pdxb-body{padding:18px 20px 20px}',
    '.pdxb-f{display:block;margin:0 0 14px}',
    '.pdxb-f > span{display:block;font-size:13px;font-weight:600;margin-bottom:5px}',
    '.pdxb-f input,.pdxb-f select,.pdxb-f textarea{width:100%;box-sizing:border-box;',
    'padding:11px 12px;border:1px solid #cfd6de;border-radius:10px;font:inherit;background:#fff}',
    '.pdxb-f input:focus,.pdxb-f select:focus,.pdxb-f textarea:focus{outline:none;',
    'border-color:var(--pdxb-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--pdxb-accent) 22%,transparent)}',
    '.pdxb-slots{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}',
    '.pdxb-slot{padding:10px 6px;border:1px solid #cfd6de;border-radius:10px;background:#fff;',
    'cursor:pointer;font:600 13px/1 inherit}',
    '.pdxb-slot[aria-pressed="true"]{background:var(--pdxb-accent);border-color:var(--pdxb-accent);color:#fff}',
    '.pdxb-slot:focus-visible{outline:2px solid var(--pdxb-accent);outline-offset:2px}',
    '.pdxb-act{display:flex;gap:10px;margin-top:18px}',
    '.pdxb-btn{flex:1;padding:13px;border-radius:10px;border:none;cursor:pointer;',
    'font:700 15px/1 inherit;background:var(--pdxb-accent);color:#fff}',
    '.pdxb-btn[disabled]{opacity:.45;cursor:not-allowed}',
    '.pdxb-btn.ghost{background:#fff;color:#12161c;border:1px solid #cfd6de}',
    '.pdxb-btn:focus-visible{outline:2px solid #12161c;outline-offset:2px}',
    '.pdxb-note{font-size:12.5px;color:#5b6472;margin:14px 0 0;line-height:1.5}',
    '.pdxb-ok{text-align:center;padding:8px 0}',
    '.pdxb-ok .tick{width:52px;height:52px;border-radius:50%;background:var(--pdxb-accent);',
    'color:#fff;display:flex;align-items:center;justify-content:center;font-size:27px;margin:0 auto 14px}',
    '.pdxb-sum{text-align:left;background:#f5f7f9;border-radius:12px;padding:14px;margin:14px 0;font-size:14px}',
    '.pdxb-sum div{display:flex;justify-content:space-between;gap:12px;padding:3px 0}',
    '.pdxb-sum b{font-weight:600}',
  ].join('')
  document.head.appendChild(css)
  document.documentElement.style.setProperty('--pdxb-accent', biz.colour)

  /* ── shell ──────────────────────────────────────────────────── */
  var ov = document.createElement('div')
  ov.className = 'pdxb-ov'
  ov.hidden = true
  ov.innerHTML =
    '<div class="pdxb-card" role="dialog" aria-modal="true" aria-labelledby="pdxb-title">' +
      '<div class="pdxb-hd">' +
        '<div><h2 id="pdxb-title">Request an appointment</h2>' +
        '<p class="pdxb-sub">' + esc(biz.name) + '</p></div>' +
        '<button class="pdxb-x" type="button" aria-label="Close">\u00d7</button>' +
      '</div>' +
      '<div class="pdxb-steps" aria-hidden="true">' +
        '<span class="pdxb-dot on"></span><span class="pdxb-dot"></span><span class="pdxb-dot"></span>' +
      '</div>' +
      '<div class="pdxb-body"></div>' +
    '</div>'
  document.body.appendChild(ov)

  var card = ov.querySelector('.pdxb-card')
  var body = ov.querySelector('.pdxb-body')
  var dots = ov.querySelectorAll('.pdxb-dot')

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    })
  }

  /** Next 14 days, skipping days the business is closed. */
  function dateOptions() {
    var out = []
    var d = new Date()
    for (var i = 1; out.length < 12 && i < 21; i++) {
      var t = new Date(d.getTime() + i * 86400000)
      var dow = t.getDay()
      if (dow === 0 && /closed/i.test(biz.hours.sunday || '')) continue
      out.push({
        value: t.toISOString().slice(0, 10),
        label: t.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
      })
    }
    return out
  }

  var SLOTS = ['9:30 am', '11:00 am', '12:30 pm', '3:00 pm', '4:30 pm', '6:00 pm']

  function render() {
    dots.forEach(function (d, i) { d.classList.toggle('on', i < step) })

    if (step === 1) {
      body.innerHTML =
        '<label class="pdxb-f"><span>What do you need?</span>' +
          '<select id="pdxb-service">' +
            biz.services.map(function (s) { return '<option>' + esc(s.name) + '</option>' }).join('') +
          '</select></label>' +
        '<label class="pdxb-f"><span>Preferred day</span>' +
          '<select id="pdxb-date">' +
            dateOptions().map(function (o) { return '<option value="' + o.value + '">' + esc(o.label) + '</option>' }).join('') +
          '</select></label>' +
        '<fieldset style="border:none;padding:0;margin:0"><legend class="pdxb-f" style="padding:0"><span>Preferred time</span></legend>' +
          '<div class="pdxb-slots">' +
            SLOTS.map(function (s) {
              return '<button type="button" class="pdxb-slot" aria-pressed="false">' + esc(s) + '</button>'
            }).join('') +
          '</div></fieldset>' +
        '<div class="pdxb-act"><button type="button" class="pdxb-btn" id="pdxb-next" disabled>Continue</button></div>' +
        '<p class="pdxb-note">Times shown are usual opening hours, not live availability. ' +
        'We confirm the exact slot when we reply.</p>'

      var slots = body.querySelectorAll('.pdxb-slot')
      var next = body.querySelector('#pdxb-next')
      slots.forEach(function (b) {
        b.addEventListener('click', function () {
          slots.forEach(function (x) { x.setAttribute('aria-pressed', 'false') })
          b.setAttribute('aria-pressed', 'true')
          picked.time = b.textContent
          next.disabled = false
        })
      })
      next.addEventListener('click', function () {
        picked.service = body.querySelector('#pdxb-service').value
        var ds = body.querySelector('#pdxb-date')
        picked.date = ds.options[ds.selectedIndex].text
        step = 2
        track('booking_step', { step: 2, service: picked.service })
        render()
      })
      focusFirst()

    } else if (step === 2) {
      /* Three fields. Doc 1 and Doc 2 both list long forms under what not to build. */
      body.innerHTML =
        '<label class="pdxb-f"><span>Your name</span><input id="pdxb-name" type="text" autocomplete="name" required></label>' +
        '<label class="pdxb-f"><span>Phone number</span><input id="pdxb-phone" type="tel" autocomplete="tel" inputmode="tel" required></label>' +
        '<label class="pdxb-f"><span>Anything we should know? <em style="font-weight:400;color:#5b6472">(optional)</em></span>' +
          '<textarea id="pdxb-notes" rows="2"></textarea></label>' +
        '<div class="pdxb-act">' +
          '<button type="button" class="pdxb-btn ghost" id="pdxb-back">Back</button>' +
          '<button type="button" class="pdxb-btn" id="pdxb-send">Send request</button>' +
        '</div>' +
        '<p class="pdxb-note">Three fields, because longer forms lose more enquiries than they qualify.</p>'

      body.querySelector('#pdxb-back').addEventListener('click', function () { step = 1; render() })
      body.querySelector('#pdxb-send').addEventListener('click', function () {
        picked.name = body.querySelector('#pdxb-name').value.trim()
        picked.phone = body.querySelector('#pdxb-phone').value.trim()
        picked.notes = body.querySelector('#pdxb-notes').value.trim()
        if (!picked.name || !picked.phone) {
          var bad = body.querySelector(picked.name ? '#pdxb-phone' : '#pdxb-name')
          bad.style.borderColor = '#d33'
          bad.focus()
          return
        }
        step = 3
        track('booking_completed', { service: picked.service, date: picked.date, time: picked.time })
        render()
      })
      focusFirst()

    } else {
      var msg = 'Appointment request for ' + biz.name + '\n\n' +
        'Service: ' + picked.service + '\n' +
        'Preferred: ' + picked.date + ', ' + picked.time + '\n' +
        'Name: ' + picked.name + '\n' +
        'Phone: ' + picked.phone +
        (picked.notes ? '\nNotes: ' + picked.notes : '')

      body.innerHTML =
        '<div class="pdxb-ok">' +
          '<div class="tick" aria-hidden="true">\u2713</div>' +
          '<h3 style="margin:0 0 6px;font-size:17px">Ready to send</h3>' +
          '<p style="margin:0;font-size:14px;color:#5b6472">' +
            'Send this on WhatsApp and we will confirm your slot, usually within the hour.' +
          '</p>' +
          '<div class="pdxb-sum">' +
            row('Service', picked.service) + row('Preferred', picked.date + ', ' + picked.time) +
            row('Name', picked.name) + row('Phone', picked.phone) +
          '</div>' +
          '<div class="pdxb-act">' +
            '<a class="pdxb-btn" style="text-decoration:none;text-align:center" ' +
              'href="' + biz.waLink(msg) + '" target="_blank" rel="noopener noreferrer" id="pdxb-wa">' +
              'Send on WhatsApp</a>' +
          '</div>' +
          '<div class="pdxb-act" style="margin-top:10px">' +
            '<a class="pdxb-btn ghost" style="text-decoration:none;text-align:center" ' +
              'href="tel:' + esc(biz.phone) + '">Or call ' + esc(biz.phone) + '</a>' +
          '</div>' +
          '<p class="pdxb-note">Nothing is booked until we reply and confirm.</p>' +
        '</div>'

      body.querySelector('#pdxb-wa').addEventListener('click', function () {
        track('booking_handoff', { channel: 'whatsapp', service: picked.service })
      })
      focusFirst()
    }
  }

  function row(k, v) {
    return '<div><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>'
  }

  function focusFirst() {
    var f = card.querySelector('select,input,button:not(.pdxb-x),a.pdxb-btn')
    if (f) f.focus()
  }

  /* ── open / close, with focus management ────────────────────── */
  function open(trigger) {
    lastTrigger = trigger || null
    step = 1
    picked = { service: '', date: '', time: '', name: '', phone: '', notes: '' }
    ov.hidden = false
    document.body.style.overflow = 'hidden'
    track('booking_started', {})
    render()
  }
  function close() {
    ov.hidden = true
    document.body.style.overflow = ''
    if (lastTrigger && lastTrigger.focus) lastTrigger.focus()
  }

  ov.querySelector('.pdxb-x').addEventListener('click', close)
  ov.addEventListener('mousedown', function (e) { if (e.target === ov) close() })
  document.addEventListener('keydown', function (e) {
    if (ov.hidden) return
    if (e.key === 'Escape') { close(); return }
    if (e.key !== 'Tab') return
    var f = card.querySelectorAll('a[href],button:not([disabled]),select,input,textarea')
    if (!f.length) return
    var first = f[0], last = f[f.length - 1]
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  })

  /**
   * Hijack the booking buttons the designs already have, so no page markup changes.
   * Anything that is already a tel: or wa.me link is left alone — those work, and
   * replacing a one-tap call with a modal would be a downgrade on mobile.
   */
  var WORDS = /book|appointment|schedule|reserve|consult|enquir|reserve a table/i
  document.addEventListener('click', function (e) {
    var el = e.target.closest('a,button')
    if (!el || !ov.hidden) return
    var href = (el.getAttribute('href') || '').toLowerCase()
    if (href.indexOf('tel:') === 0 || href.indexOf('wa.me') > -1 || href.indexOf('mailto:') === 0) return
    if (el.closest('.pdxb-ov') || el.closest('.pchat-win') || el.closest('.pdxb')) return
    if (!WORDS.test(el.textContent || '')) return
    e.preventDefault()
    open(el)
  }, true)

  window.ParadoxBooking = { open: open, close: close }
})()
