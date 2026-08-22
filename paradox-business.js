/**
 * paradox-business.js — the Business Knowledge Core.
 *
 * Doc 2 section 7 calls one structured source of truth "one of the most important
 * architectural decisions", and section 36 principle 2 is "business facts must live
 * in structured data". Every page already had a window.ParadoxChat with name, colour,
 * phone and services. This normalises that into a fuller business object and lets the
 * booking flow, quote estimator, assistant, map and analytics all read from ONE place.
 *
 * Nothing here overrides a page that already declares a value. A page can set as much
 * or as little as it likes; sensible per-industry defaults fill the rest so 51 demos
 * did not need 51 hand edits.
 *
 * Load order matters: this must come before booking / quote / map / analytics.
 *
 * ── PRICE BANDS ARE ILLUSTRATIVE ──────────────────────────────────────────────
 * The bands below are demo figures so the estimator has something to work with.
 * They are labelled as estimates everywhere they surface, per Doc 2 section 4.3
 * ("the estimate should clearly be labeled as an estimate when not final").
 * Replace them with the client's real numbers on delivery — one object, one edit.
 */
(function () {
  'use strict'

  var chat = window.ParadoxChat || {}

  /** Which industry this page is, inferred from the URL. Cheap and reliable enough. */
  function industry() {
    var p = location.pathname.toLowerCase()
    if (/dental|dentist/.test(p)) return 'dental'
    if (/dermatology|derma|skin/.test(p)) return 'dermatology'
    if (/\/eye\/|optic|vision/.test(p)) return 'eye'
    if (/physio/.test(p)) return 'physiotherapy'
    if (/beauty|salon|spa/.test(p)) return 'beauty'
    if (/food|restaurant|cafe|dining|bakery/.test(p)) return 'food'
    if (/professional|law|account|consult|financial/.test(p)) return 'professional'
    if (/retail|jewel|fashion|furniture|electronics|shop/.test(p)) return 'retail'
    return 'general'
  }

  /* Indicative price bands in INR. Demo values — see the note above. */
  var BANDS = {
    dental:        { unit: '\u20b9', low: 1500,  high: 45000, label: 'per treatment' },
    dermatology:   { unit: '\u20b9', low: 1200,  high: 30000, label: 'per session' },
    eye:           { unit: '\u20b9', low: 800,   high: 25000, label: 'per procedure' },
    physiotherapy: { unit: '\u20b9', low: 700,   high: 12000, label: 'per course' },
    beauty:        { unit: '\u20b9', low: 600,   high: 20000, label: 'per service' },
    food:          { unit: '\u20b9', low: 400,   high: 4000,  label: 'per head' },
    professional:  { unit: '\u20b9', low: 2500,  high: 75000, label: 'per engagement' },
    retail:        { unit: '\u20b9', low: 1500,  high: 90000, label: 'per piece' },
    general:       { unit: '\u20b9', low: 1000,  high: 25000, label: 'estimated' },
  }

  /* Whether this trade books appointments. Drives whether the booking flow appears. */
  var APPOINTMENT_TRADES = ['dental', 'dermatology', 'eye', 'physiotherapy', 'beauty', 'professional']

  var ind = industry()
  var band = BANDS[ind] || BANDS.general

  var services = (chat.services && chat.services.length)
    ? chat.services.slice()
    : ['General consultation']

  /**
   * Spread the band across the service list so the estimator returns a different
   * range per service rather than one number for everything. Deterministic, so the
   * same service always quotes the same range.
   */
  function bandFor(name, i, n) {
    var span = band.high - band.low
    var lo = Math.round((band.low + (span * i) / Math.max(1, n)) / 100) * 100
    var hi = Math.round((lo + span / Math.max(2, n) + band.low) / 100) * 100
    return { low: lo, high: hi }
  }

  var business = {
    /* ── Identity ─────────────────────────────────────────────── */
    name: chat.name || document.title.split(/[\u2014|]/)[0].trim() || 'This business',
    colour: chat.color || '#0d9488',
    industry: ind,

    /* ── Contact ──────────────────────────────────────────────── */
    phone: chat.phone || '+917206242521',
    whatsapp: String(chat.whatsapp || '917206242521').replace(/[^0-9]/g, ''),

    /* ── Services, each with an indicative band ───────────────── */
    services: services.map(function (s, i) {
      var b = bandFor(s, i, services.length)
      return { name: s, low: b.low, high: b.high }
    }),

    currency: band.unit,
    priceBasis: band.label,

    /* ── Opening hours. Demo defaults; a page may override. ───── */
    hours: chat.hours || {
      weekday: '9:00 am \u2013 7:00 pm',
      saturday: '9:00 am \u2013 4:00 pm',
      sunday: 'Closed',
    },

    /* ── Location. Used by the map module. ────────────────────── */
    location: chat.location || { area: 'Mumbai', country: 'India' },

    takesAppointments: chat.takesAppointments !== undefined
      ? !!chat.takesAppointments
      : APPOINTMENT_TRADES.indexOf(ind) > -1,

    /** Everything user-facing routes through here, so the number is never duplicated. */
    waLink: function (message) {
      return 'https://wa.me/' + this.whatsapp +
             (message ? '?text=' + encodeURIComponent(message) : '')
    },

    money: function (n) {
      return this.currency + Number(n).toLocaleString('en-IN')
    },
  }

  window.ParadoxBusiness = business

  /* Keep the assistant working off the same object rather than a second copy. */
  window.ParadoxChat = window.ParadoxChat || {}
  window.ParadoxChat.name = business.name
  window.ParadoxChat.color = business.colour
  window.ParadoxChat.phone = business.phone
  window.ParadoxChat.whatsapp = business.whatsapp
  if (!window.ParadoxChat.services || !window.ParadoxChat.services.length) {
    window.ParadoxChat.services = services
  }
})()
