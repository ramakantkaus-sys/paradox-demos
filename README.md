# paradox-demos

Live demo sites for The Paradox website builds. Served by GitHub Pages at
**https://demos.theparadox.online** (custom domain via the `CNAME` file — don't delete it).

Because it's a project site on a custom domain, GitHub serves this repo at the **root** of
that domain. There is no `/paradox-demos` path segment. Asset links are absolute (`/assets/...`,
`/chatbot.js`, `/paradox-badge.js`) which is why they work from any folder depth.

---

## ⚠️ Rebuild the CSS after any HTML change

```
npm install     # once
npm run css     # after editing any .html, and after running deepen_demos.py
```

Tailwind scans the HTML and emits only the classes it finds. **Add a class and forget to
rebuild, and that class silently does nothing** — the page renders unstyled in that spot with
no error anywhere. `deepen_demos.py` inserts new markup, so it must be followed by `npm run css`.

This replaced `cdn.tailwindcss.com`, the Tailwind Play CDN, which compiled CSS in the visitor's
browser at runtime: roughly 400 kB of JavaScript before anything was styled, so every page
flashed unstyled first. Worst on the slow mobile connections these demos actually get opened on.
The built stylesheet is 45.5 kB and needs no JavaScript.

---

## Layout

```
index.html · 404.html     the showcase hub (currently identical files)
chatbot.js                shared chat widget. Configured per page via window.ParadoxChat
paradox-badge.js          demo attribution + WhatsApp badge (see below)
deepen_demos.py           content personalisation, driven by <!--PARADOX:...--> markers
assets/tailwind.css       built stylesheet — generated, do not edit by hand
assets/ph/*.svg           generated placeholder images
src/input.css             Tailwind entry point
animated/                 7 cinematic / real-time 3D demos
multipage/dental_premium/ 4-page site demo
<industry>/               8 industries x 5 styles, plus an index per industry
```

## Things that will bite you

**Don't edit `assets/tailwind.css`.** It's generated. `npm run css` overwrites it.

**Don't touch the `<!--PARADOX:FIELD:START-->` markers.** `deepen_demos.py` uses them to inject
per-client content. Removing one silently stops that field personalising.

**Remove the badge before delivering a client site.** `paradox-badge.js` renders a
bottom-left pill reading *Demo · Paradox Studio · Get this site*. It exists so a forwarded demo
credits the studio and gives the reader a WhatsApp route. On a real client's live site it is
wrong — delete the `<script src="/paradox-badge.js"></script>` line.

The badge takes bottom-left because `chatbot.js` owns bottom-right. Several designs have a
mobile-only sticky CTA bar pinned to the bottom; the badge detects any full-width fixed element
at the viewport bottom on narrow screens and hides itself rather than covering the client's CTA.

**`netlify.toml` is a leftover** from a previous host. GitHub Pages ignores it. Harmless, but
it's dead weight.

---

## Local preview

```
npm run serve      # http://127.0.0.1:8099
```

Use a server, not `file://` — the absolute asset paths won't resolve off the filesystem.

---

## Images

Every demo ships real photographs from [Pexels](https://www.pexels.com/api/). 188 images,
about 3.3 MB total, averaging 18 kB each. Credits are recorded in `assets/img/CREDITS.txt` —
the Pexels licence permits commercial use and does not require attribution, but recording it
is good practice.

### Regenerating

```
node tools/fetch-images.js --dry              show the query plan, call nothing
node tools/fetch-images.js --only dental      one industry folder
node tools/fetch-images.js                    everything (skips files already present)
node tools/swap-to-photos.js                  repoint <img> tags
node tools/swap-css-bg.js                     repoint CSS background-image url()
npm run css                                   always, after any HTML change
```

`PEXELS_API_KEY` is read from `theparadox/.env.local`. The API allows 200 requests/hour, so
run one folder at a time on a cold cache.

### Three things that will bite you

**Every image is cropped to its slot's exact dimensions and written as WebP.** That is not
cosmetic. Dropping full-resolution photos straight in would have undone the page-speed work
that removed the runtime Tailwind CDN. Average page weight including all assets is 131 kB.

**Slots sharing a label must get different photos.** `dr` is referenced by 11 separate slots
and `google-map` by 14. Taking the first search result for each gave every doctor the same
face, which is exactly what made the pages feel dead. `candidateOrder()` assigns each slot an
ordinal within its query group so they pick different candidates — hashing the filename was
tried first and produced collisions by birthday chance. This is why `per_page` is 15: it must
exceed the largest group.

**`.pexels-cache.json` is committed on purpose.** It pins which photo each slot uses. Delete
it and a re-run will both burn API quota and silently pick different images, because Pexels
search results change over time.

### On delivery to a client

Three things in a demo are illustrative and must be replaced before a real business goes live:

- **Staff portraits** (`dr`, `pt`, `stylist`, `coach`, `ca`, `adv`) — stock people presented
  as the practice's team. Replace with the client's real staff photos.
- **Before/after images** — fine on a fictional demo, but a real clinic publishing stock or
  generated treatment results is making an unsubstantiated claim about its own outcomes, which
  is regulated advertising in most markets. Replace with the client's own consented cases, or
  remove the section.
- **The Paradox Studio badge** — remove the `paradox-badge.js` include.

`google-map` slots are currently a photo standing in for a map. On a real client site these
should become an actual Google Maps embed, which also gives the site the directions link it
otherwise lacks.
