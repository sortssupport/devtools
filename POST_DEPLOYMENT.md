# Post-Deployment Launch Checklist

## 1. Deploy with Cloudflare Pages

### GitHub
1. Push this repository to GitHub.
2. Open Cloudflare Dashboard > Workers & Pages > Create application > Pages.
3. Connect the repository.
4. Set build command `npm run build` and output directory `dist`.
5. Set Node 22 or current LTS and deploy.

### Wrangler CLI
```powershell
npm install -D wrangler
npx wrangler login
npm run build
npx wrangler pages deploy dist --project-name parserdevtools
```

## 2. Attach custom domain

1. Register `parserdevtools.com` or `parserdevtools.dev` with your preferred registrar.
2. In Cloudflare Pages > Custom domains, add the domain.
3. Update DNS nameservers or CNAME records exactly as Cloudflare instructs.
4. Confirm Universal SSL is active and force HTTPS.
5. Confirm canonical metadata resolves to `https://parserdevtools.com` in the production custom-domain configuration.

## 3. Configure IDs

1. Copy `.env.example` to `.env` for local testing.
2. In Cloudflare Pages > Settings > Environment variables, add:
   - `PUBLIC_ADSENSE_CLIENT_ID=ca-pub-...`
   - `PUBLIC_CF_ANALYTICS_TOKEN=...`
   - `PUBLIC_GA4_ID=G-...`
3. Replace the publisher ID in `public/ads.txt`.
4. Create real AdSense ad units and enter them as slot IDs in `AdSlot.astro` or the ad rendering logic.

## 4. Submit to search engines

### Google Search Console
1. Add the domain property for `https://parserdevtools.com/`.
2. Verify with DNS TXT or Cloudflare integration.
3. Open Sitemaps and submit `sitemap-index.xml`.
4. Request indexing for the homepage and primary tool routes.

### Bing Webmaster Tools
1. Add and verify `https://parserdevtools.com/`.
2. Submit `https://parserdevtools.com/sitemap-index.xml`.
3. Import existing Google Search Console properties where available.

## 5. Enable analytics

1. In Cloudflare Dashboard, open Web Analytics and create a site for the domain.
2. Copy the beacon token to `PUBLIC_CF_ANALYTICS_TOKEN`.
3. Create a GA4 property and web data stream.
4. Copy the `G-...` measurement ID to `PUBLIC_GA4_ID`.
5. Validate `tool_used`, `copy_output` and `download_file` events in GA4 DebugView.

## 6. Apply for AdSense

1. Keep all tool and legal pages live before application.
2. Confirm `ads.txt` is publicly accessible.
3. Apply through adsense.google.com.
4. Add the approved publisher ID and real ad-slot IDs.
5. Review earnings and RPM in AdSense Reports by page; do not place ads near copy/download controls.
