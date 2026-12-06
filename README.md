# ParserDevTools

A privacy-first, local-execution developer utility suite built with Astro, React islands, TypeScript and Tailwind CSS.

## Development

```powershell
npm install
npm run dev
```

Astro 5 supports Node 18.20.8 or newer. The production site is fully static.

## Build

```powershell
npm run build
npm run preview
```

The deployable Cloudflare Pages output is in `dist/`.

## Cloudflare Pages

- Build command: `npm run build`
- Build output directory: `dist`
- Compatibility Node: Node 22 or current LTS
- Add environment values from `.env.example` under Pages environment variables.
- Add a custom domain and Cloudflare-provided SSL in Pages settings.

For CLI deployment:

```powershell
npm install -D wrangler
npx wrangler login
npm run build
npx wrangler pages deploy dist --project-name parserdevtools
```

## Analytics and advertising

Set `PUBLIC_ADSENSE_CLIENT_ID`, `PUBLIC_CF_ANALYTICS_TOKEN`, and `PUBLIC_GA4_ID` in Cloudflare Pages. Replace the placeholder publisher ID in `public/ads.txt` with the real AdSense ID. Create real ad-slot IDs before production monetization.

## Launch

See `POST_DEPLOYMENT.md` for the complete custom-domain, sitemap, Search Console, Bing, analytics and AdSense checklist.
