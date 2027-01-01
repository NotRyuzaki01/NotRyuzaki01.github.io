# Homepage v1 archive (pre-redesign, Dec 17, 2026)

`index.html` in this folder is the previous homepage (ARTEM OS),
archived before the Dec 17, 2026 redesign. Its styles/scripts
(`assets/system.css`, `assets/portfolio.css`, `assets/animations.css`,
`assets/portfolio.js`, `assets/contact.js`, `assets/animations.js`) were
left untouched in the repo, so this file still works as-is.

The page has a `noindex` tag so search engines skip it, and its visit count
was updated to 1.1M+.

## How to revert
Remove the `<meta name="robots" content="noindex">` line first, or search
engines will drop the homepage.

Copy this folder's `index.html` over the repo-root `index.html`
(on GitHub: open `archive/v1/index.html` → copy contents → paste into
root `index.html` → commit; or ask Jarvis to do it). GitHub Pages will
redeploy artem-kotliar.me with the old homepage in a minute or two.
Nothing else needs to change — /card/, /cyberaware/, /assets/resume.pdf
and CNAME were never touched by the redesign.
