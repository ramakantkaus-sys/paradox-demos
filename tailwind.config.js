/** Tailwind config for the demo sites.
 *  Replaces the runtime Play CDN (cdn.tailwindcss.com), which shipped ~400 kB of JS
 *  and compiled CSS in the visitor's browser — a flash of unstyled content on every
 *  load, worst on the slow mobile connections these demos are opened on.
 *  No page declared an inline `tailwind.config`, so stock defaults are all that is needed.
 */
module.exports = {
  content: ['./*.html', './animated/**/*.html', './multipage/**/*.html',
            './beauty/*.html', './dental/*.html', './dermatology/*.html',
            './eye/*.html', './food/*.html', './physiotherapy/*.html',
            './professional/*.html', './retail/*.html'],
  theme: { extend: {} },
  plugins: [],
}