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
