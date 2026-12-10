# DevTools by SORTS ToolStack

A privacy-first developer utility workbench built with **Astro 5**, **React 19** islands, **TypeScript**, and **Tailwind CSS v4**. Most tool processing runs locally in the browser. Optional URL fetches contact the URL you enter, and browser speech recognition may use the browser provider; DevTools does not provide a server-side user-content upload endpoint.

---

## Features & Included Tools

| Tool | Route | Capabilities |
| --- | --- | --- |
| **JSON Formatter & Validator** | `/json-formatter` | Beautify (2 or 4 spaces), minify, validate with syntax error character positions, copy, and download `.json` files |
| **JSON Diff Checker** | `/json-diff` | Side-by-side JSON comparison with optional key-order normalization and highlighted additions/removals |
| **JSON to TypeScript & SQL** | `/json-to-typescript` | Infer nested TypeScript interfaces and `CREATE TABLE` SQL DDL from JSON payloads |
| **JWT Decoder** | `/jwt-decoder` | Decode Base64URL header & payload claims, inspect `iat`/`nbf`/`exp` in local and UTC time, and check expiry status |
| **Regex Tester & Cheat Sheet** | `/regex-tester` | Live JavaScript `RegExp` testing, `g`/`i`/`m`/`s` flags, highlighted matches, capture groups, and presets (Email, Indian PAN, Aadhaar, URL, ISO Date) |
| **Cron Expression Generator** | `/cron-expression-generator` | Visual 5-field Unix cron builder, plain-English translation, and next 10 execution previews (Local & UTC) |
| **Base64, URL & Crypto Hash Encoder** | `/base64-hash-encoder` | Base64, Base64URL, URL encode/decode, Web Crypto `SHA-256` & `SHA-512` hashing, and bulk UUID v4 generation |

Additional static pages: `/about`, `/privacy-policy`, `/terms`, and `/contact`.

Additional client-side tools: `/xml-formatter`, `/html-formatter`, `/css-minifier`, `/js-minifier`, `/sql-formatter`, `/yaml-to-json`, `/json-to-csv`, and `/markdown-editor`.

### SEO & Website Tools

- `/meta-tag-generator` — Create page metadata and preview a search snippet.
- `/meta-tag-analyzer` — Audit pasted page HTML or a CORS-enabled URL.
- `/xml-sitemap-generator` and `/xml-sitemap-validator` — Create or validate sitemap XML.
- `/robots-txt-generator` — Compose crawler directives and download robots.txt.
- `/schema-markup-generator` — Generate JSON-LD for common Schema.org types.
- `/open-graph-generator` — Create social-sharing tags and preview a card.
- `/keyword-density-checker` and `/website-word-counter` — Inspect text and page content.
- `/text-case-slug-generator` — Existing case/slug route, upgraded with bulk slug options.
- `/broken-link-checker` and `/website-speed-checker` — Inspect page markup and browser-accessible resources.

### Text & Writing Tools

- `/word-counter`, `/character-counter`, `/sentence-counter`, and `/reading-time-calculator`
- `/case-converter`, `/text-diff-checker`, `/duplicate-line-remover`, `/text-repeater`, and `/text-reverser`
- `/grammar-style-checker`, `/typing-speed-test`, and `/speech-to-text`

Tool metadata and category navigation for these routes are maintained in `src/data/toolCatalog.ts`; the shared static route is `src/pages/[tool].astro`.

---

## UI & Design System

- **Restrained, neutral-first palette**: Uses paper-light defaults (`#fafafa` / `#ffffff`, `#18181b` ink, `#e4e4e7` borders) with a single muted blue accent (`#2563eb` light / `#3b82f6` dark) and subtle semantic status colors (`--ok`, `--err`) only where meaningful.
- **Light & Dark Themes**: Toggle via the header `◐` button; preference is persisted in `localStorage`.
- **Command Search (`⌘K` / `Ctrl+K`)**: Instant modal tool switcher accessible from the header or keyboard shortcut.
- **Responsive Layout**: Sticky desktop sidebar that collapses into a mobile drawer on screens `< 768px`.

---

## Tech Stack

- **Framework**: [Astro](https://astro.build/) `^5.16.6` (`output: 'static'`)
- **UI Islands**: [React](https://react.dev/) `^19.3.1` via `@astrojs/react`
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) `^4.3.5` (`@tailwindcss/vite`) + CSS custom properties in `src/styles/global.css`
- **Icons**: `lucide-react`
- **Tool Libraries**:
  - `diff` — JSON structural diffing
  - `cron-parser` & `cronstrue` — Cron expression parsing, next-run calculation, and human-readable descriptions
  - Native Browser APIs (`JSON`, `RegExp`, `atob`/`btoa`, `crypto.subtle`, `crypto.randomUUID`)
- **SEO & Sitemap**: `@astrojs/sitemap` + JSON-LD structured data (`SeoSchema.astro`)
- **Deployment Tooling**: `wrangler` (Cloudflare Pages)

---

## Project Structure

```text
devtools/
├── public/
│   ├── ads.txt                 # AdSense publisher declaration
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── AdSlot.astro        # Dev preview / production AdSense slot wrapper
│   │   ├── SeoWebsiteTools.tsx # Browser-based SEO and website utilities
│   │   ├── TextWritingTools.tsx # Browser-based text and writing utilities
│   │   ├── Base64HashEncoder.tsx
│   │   ├── CopyButton.tsx      # Shared clipboard copy button with feedback
│   │   ├── CronGenerator.tsx
│   │   ├── JsonDiff.tsx
│   │   ├── JsonFormatter.tsx
│   │   ├── JsonToTypeScript.tsx
│   │   ├── JwtDecoder.tsx
│   │   ├── RegexTester.tsx
│   │   ├── SeoSchema.astro     # JSON-LD WebApplication & FAQPage schema
│   │   ├── ToolGuide.astro     # Usage guide & FAQ section per tool
│   │   └── analytics.ts        # GA4 custom event helper (tool_used, copy_output, download_file)
│   ├── layouts/
│   │   └── ToolLayout.astro    # Shared shell: header, sidebar, search modal, theme toggle, footer
│   ├── data/
│   │   └── toolCatalog.ts      # SEO/text tool metadata, FAQ, and navigation groups
│   ├── pages/
│   │   ├── [tool].astro        # Static SEO/text tool routes
│   │   ├── index.astro
│   │   ├── json-formatter.astro
│   │   ├── json-diff.astro
│   │   ├── json-to-typescript.astro
│   │   ├── jwt-decoder.astro
│   │   ├── regex-tester.astro
│   │   ├── cron-expression-generator.astro
│   │   ├── base64-hash-encoder.astro
│   │   ├── about.astro
│   │   ├── privacy-policy.astro
│   │   ├── terms.astro
│   │   └── contact.astro
│   └── styles/
│       └── global.css          # Theme tokens, button/toolbar/editor primitives, responsive rules
├── .env.example
├── astro.config.mjs
├── package.json
├── tsconfig.json
├── wrangler.jsonc
├── AGENTS.md
└── POST_DEPLOYMENT.md
```

---

## Getting Started

### Prerequisites

- **Node.js** `>= 18.20.8` (Node 22 LTS recommended)

### Installation & Local Development

```powershell
npm install
npm run dev
```

The app runs locally at `http://localhost:4321/`.

> **Note:** On Windows PowerShell where `npm.ps1` execution is restricted, use `npm.cmd` / `npx.cmd` instead of `npm` / `npx`.  
> Background dev server mode (per `AGENTS.md`): `astro dev --background` (manage with `astro dev status`, `astro dev logs`, `astro dev stop`).

### Production Build & Preview

```powershell
npm run build
npm run preview
```

Static output is generated in `dist/`.

---

## Environment Variables

Copy `.env.example` to `.env` for local configuration, or set these in your hosting provider (e.g., Cloudflare Pages):

| Variable | Description |
| --- | --- |
| `PUBLIC_SITE_URL` | Canonical production URL (defaults to `https://devtools.sortstoolstack.in`) |
| `PUBLIC_ADSENSE_CLIENT_ID` | Google AdSense publisher ID (`ca-pub-...`) |
| `PUBLIC_CF_ANALYTICS_TOKEN` | Cloudflare Web Analytics beacon token |
| `PUBLIC_GA4_ID` | Google Analytics 4 measurement ID (`G-...`) |

---

## Analytics & Advertising

- **Analytics**: `src/components/analytics.ts` emits `tool_used`, `copy_output`, and `download_file` events to `gtag` when `PUBLIC_GA4_ID` is configured.
- **Advertising**: `src/components/AdSlot.astro` renders a development preview only when the corresponding client and slot IDs are configured, and production AdSense units when configured. It emits no empty ad placeholder when environment variables are unset. Update `public/ads.txt` with your publisher ID before production launch.

---

## Deployment (Cloudflare Pages)

### Dashboard (Git Integration)

- **Build command**: `npm run build`
- **Build output directory**: `dist`
- **Node version**: Node 22 (or current LTS)
- Add environment variables from `.env.example` under **Settings > Environment variables**.

### Wrangler CLI

```powershell
npx wrangler login
npm run build
npx wrangler pages deploy dist --project-name devtools-sortstooltech
```

Configure `devtools.sortstoolstack.in` as a custom domain on the Cloudflare Pages project before relying on its canonical URLs. In Cloudflare DNS, add a CNAME named `devtools` pointing to `devtools-sortstooltech.pages.dev`; follow Cloudflare's Pages custom-domain instructions and verify HTTPS.

The GitHub repository is `https://github.com/sortssupport/devtools`.

For custom domain setup, Search Console/Bing sitemap submission (`sitemap-index.xml`), analytics verification, and AdSense approval steps, see [POST_DEPLOYMENT.md](POST_DEPLOYMENT.md).
