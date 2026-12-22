# Éimí / eim.ie

**[https://eim.ie](https://eim.ie)**

[![Uses HTML](https://forthebadge.com/badges/uses-html.svg)](https://forthebadge.com)
[![Uses CSS](https://forthebadge.com/badges/uses-css.svg)](https://forthebadge.com)
[![Built With Love](https://forthebadge.com/badges/built-with-love.svg)](https://forthebadge.com)

![HTML5](https://img.shields.io/badge/HTML-standards--mode-7A72BD?style=for-the-badge&labelColor=1C3A2E)
![No Frameworks](https://img.shields.io/badge/Frameworks-none-EBF5EE?style=for-the-badge&labelColor=1C3A2E&color=7A72BD)
![PowerPC Friendly](https://img.shields.io/badge/PowerPC-friendly-CAC6F9?style=for-the-badge&labelColor=1C3A2E&color=7A72BD)
![Gaeilge First](https://img.shields.io/badge/Gaeilge-first-EBF5EE?style=for-the-badge&labelColor=1C3A2E&color=7A72BD)
![License: EUPL 1.2](https://img.shields.io/badge/License-EUPL%201.2-CAC6F9?style=for-the-badge&labelColor=1C3A2E&color=7A72BD)

🌿 **Cad é seo?**
Suíomh pearsanta Gaeilge-first do **Éimí Mhic an Ridire**: socair, inrochtana, retro, agus cairdiúil do PowerPC.

🌿 **What is this?**
A Gaeilge-first personal site for **Éimí Mhic an Ridire**: calm, accessible, retro, and PowerPC-friendly.

## ✨ Gnéithe / Highlights

- 🕰️ Standards-mode HTML, hand-written and lean
- 🌱 Gaeilge first, English alongside it
- ♿ Accessibility-conscious layout, contrast, focus states, and language markup
- 💾 Built for old Macs, slow links, and ordinary browsers
- 🧾 Metadata-rich: Open Graph, `rel="me"`, and Schema.org
- 🛠️ No framework, tiny no-dependency build step, no nonsense

## 🗂️ Struchtúr / Structure

```text
public/
  documents/
    european-union/{ga,en,de}/
    united-nations/ga/
  fonts/
    web/                    # small, site-served font subset
    Gaeilge/                # Gaelchló reference collection
    Gentium/                # OFL-licensed serif + webfonts
  img/
    profile/                # commissioned profile portraits
    dvs/                    # DVS identity and event artwork
    iBook/ + iMac/          # gallery photography
    projects/               # project-card imagery
  posts/
  sig/                      # signature artwork and animation
  *.htm
  style.css
  _headers
research/
  irish-language-in-europe.md
src/
  includes/
  pages/
tools/
  build.mjs
package.json
wrangler.jsonc
LICENSE.md
ASSETS.md
style.md
```

Edit pages in `src/pages/` and shared site chrome in `src/includes/`.
The generated site still lives in `public/`. See [`ASSETS.md`](ASSETS.md) for
the deployable asset inventory, path conventions, provenance, and licensing
notes.

## 🛠️ Tógáil / Build

```sh
npm run build
```

There are no package dependencies. The build script uses Node.js to combine
`src/pages/` with the shared includes and writes static `.htm` files to
`public/`.

### Léarscáil an tsuímh / Sitemap

Gineann `npm run build` léarscáil an tsuímh go huathoibríoch. Is leor URL
amháin do leathanach dátheangach.

The build regenerates `public/sitemap.xml` from the current source pages.
Keep the generated files in the patch alongside their sources. Run `npm test`
to check the sitemap, redirects and crawler configuration.

- Give each indexable page one absolute canonical URL under `https://eim.ie/`.
  Use `/` for the homepage and the exact `.htm` path elsewhere. Keep the
  Open Graph and structured data URLs aligned. Keep Gaeilge first on
  bilingual pages. English sections on the same page share its URL.
- Pages marked `noindex` or `none` and literal redirects in `public/_redirects`
  are excluded. The homepage's 200 rewrite stays indexable. Extend the
  redirect matcher before adding wildcard or parameterised rules.
- Static files outside the source pages, including both email signatures,
  stay out of the sitemap. Leave them crawlable so their robots tags work.
  Only use modification dates if reliable per-page dates become available.

`public/robots.txt` advertises the sitemap. Cloudflare may prepend managed
directives. After publishing, check both root files on eim.ie and confirm
the live robots policy and sitemap link.

### Fothaí agus dátaí / Feeds and dates

The build writes RSS 2.0 and Atom summaries to `/rss.xml` and `/atom.xml`.
For a new post, use the canonical URL in the BlogPosting JSON-LD, include
`headline`, `description` and `datePublished`, and link to two related posts.
Set `dateModified` for substantive updates. For an older post known only to
the month, use `feedMonth` (YYYY-MM) and `feedUpdated` (YYYY-MM-DD) in front
matter. This keeps the original day unspecified.

The site-wide date uses the latest Git commit affecting the sources, style,
settings or build script, in Dublin time. For a reproducible build without Git
history, set `SOURCE_DATE_EPOCH` in seconds. Otherwise the fallback is today.
Edit the dated personal update in `src/pages/now.htm` separately. The bilingual
`src/pages/404.htm` builds to `public/404.html` for Cloudflare's 404 handling.

### Mionsamhlacha / Thumbnails

The home, gallery and projects pages use small baseline JPEGs in `src`.
Modern browsers can choose larger copies from `srcset`. Keep the originals
and the generated JPEGs in Git. To regenerate from `data-original`, install
ImageMagick 7 and run `node tools/thumbnails.mjs` from the repository root.
Use a new basename when replacing an image because image URLs are cached
as immutable. Normal builds need only Node.js.

### Fógraí / IndexNow

After a push to main changes page sources, the IndexNow workflow builds and
tests the site. It checks the public verification file `/indexnow.txt`, sitemap
and changed canonical pages on eim.ie against the build before notifying
IndexNow. A stale deployment times out without submitting. Local builds and PR
previews never submit. The verification key is intentionally public.

## 🧪 Rith go háitiúil / Run Locally

Build the site, then open `public/index.htm`, or serve the folder:

```sh
npm run build
cd public
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## 🚀 Foilsiú / Deploy

Static assets live in `public/`. `wrangler.jsonc` runs `npm run build` before
Wrangler deploys, then publishes `public/` as the static assets directory.

For Cloudflare Workers Builds / Git integration, also set the build command to
`npm run build` in Cloudflare, because Workers Builds has its own build-command
setting.

## 📜 Ceadúnas / License

Source and site scaffolding: **EUPL 1.2**.
Written content and images may have their own terms, noted on-site where needed.
