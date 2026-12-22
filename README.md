# CPAMP — Project Homepage (`cpamp-hq/home`)

Live site: **<https://cpamp.seakee.dev/>** (English, default) · **<https://cpamp.seakee.dev/zh/>** (Chinese)

Static bilingual project homepage for [CPAMP](https://github.com/cpamp-hq/cpamp), deployed to GitHub Pages.

## Design Constraints

- Plain static HTML + CSS (`site/`) with `< 4 KB` zero-dependency progressive enhancement (`site/assets/site.js` for manual light/dark theme toggle, `#deploy` command copy, Hero 4-Tab switcher, and first-visit `/` → `/zh/` locale preference). Degrades cleanly when JavaScript is disabled.
- Zero external fonts, CDNs, trackers, or analytics SDKs. Light and dark themes follow `prefers-color-scheme` and manual `[data-theme]`.
- Brand icons and SVGs (`favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `assets/logo*.svg`) are copied directly from `cpamp-hq/cpamp`.
- Product showcase screenshots (`assets/img/*.webp`, paired `-light`/`-dark` window frames, diagonal split previews, and 3-phone mobile mockups) and social cards (`assets/og.jpg`, `assets/og-zh.jpg`) are captured from the v2 console via `scripts/capture-showcase.mjs`.
- Facts on the page (version, features, ports, install commands) must match the current v2.x Stable docs (v2.0.0 is the primary line; 1.x is the legacy maintenance line on `maint/1.14`); the version pill and channel cards name the latest stable release explicitly and need updating on each release.

## SEO

- English is the default language at `/` and `x-default`; Chinese lives at `/zh/`. Both pages carry `canonical`, reciprocal `hreflang`, Open Graph / Twitter cards and a JSON-LD graph (`Organization`, `WebSite`, `WebPage`, `SoftwareApplication`, `FAQPage`).
- The visible FAQ section and the `FAQPage` JSON-LD must stay in sync, and `softwareVersion` in JSON-LD must match the version pill.
- `robots.txt` points to `sitemap.xml`, which lists both language URLs with `xhtml:link` alternates; bump `<lastmod>` when page content changes.
- AI/GEO discovery layer: `llms.txt`, `llms-zh.txt` and `llms-full.txt` mirror the homepage version, links and install commands (`<link rel="describedby">` on both pages), `robots.txt` carries the `Content-Signal` directive, and `/.well-known/agent-skills/` publishes the `cpamp-deploy` skill (RFC v0.2.0 discovery index + `SKILL.md`). The deploy workflow uploads hidden files (`.nojekyll`, `.well-known/`) with `include-hidden-files: true`. Keep the `SKILL.md` `sha256` digest in `index.json` in sync whenever the skill changes.
- `/en/` is a `noindex` redirect to `/` that keeps the previously published English URL working.

## Repository Layout

```text
.
├── .github/workflows/deploy.yml   # Deploys site/ directly to GitHub Pages
├── scripts/
│   └── capture-showcase.mjs       # Reproduces Retina WebP showcase shots & OG cards from local demo
└── site/
    ├── .nojekyll
    ├── .well-known/
    │   └── agent-skills/
    │       ├── cpamp-deploy/
    │       │   └── SKILL.md       # cpamp-deploy agent skill
    │       └── index.json         # RFC v0.2.0 Agent Skills discovery index
    ├── 404.html                   # Bilingual 404 page (English first)
    ├── apple-touch-icon.png
    ├── assets/
    │   ├── img/                   # Retina light/dark window shots, split previews & mobile mockups
    │   ├── logo-white.svg
    │   ├── logo.svg
    │   ├── og-zh.jpg              # Chinese social preview card (1200×630)
    │   ├── og.jpg                 # English social preview card (1200×630)
    │   ├── pwa-icon.svg           # Standard-proportion brand mark for Web App Manifest
    │   ├── site.js                # <4 KB zero-telemetry progressive enhancement
    │   └── styles.css
    ├── en/
    │   └── index.html             # Redirect from the old English URL to /
    ├── favicon.ico
    ├── favicon.svg
    ├── index.html                 # English homepage (/)
    ├── llms-full.txt              # Full technical overview for AI assistants
    ├── llms-zh.txt                # Chinese overview for AI assistants
    ├── llms.txt                   # English overview for AI assistants
    ├── robots.txt
    ├── site.webmanifest
    ├── sitemap.xml
    └── zh/
        └── index.html             # Chinese homepage (/zh/)
```

## Local Preview

Serve `site/` with any static HTTP server, for example:

```bash
python3 -m http.server 8080 --directory site
```

## Related Sites

- Documentation: <https://cpamp-docs.seakee.dev/> (`/` = v2 Stable, `/en/` = v2 English, `/v1/` = 1.x legacy)
- Online Demo: <https://cpamp-demo.seakee.dev/> (`/` = v2 Stable, `/v1/` = 1.x legacy)
- Product Repository: <https://github.com/cpamp-hq/cpamp>
