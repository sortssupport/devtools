# Post-Deployment Launch Checklist

## 1. Deploy with Cloudflare Pages

### GitHub
1. Push this repository to GitHub.
2. Open Cloudflare Dashboard > Workers & Pages > Create application > Pages.
3. Connect `sortssupport/devtools` and create/select the Pages project `devtools-sortstooltech`.
4. Set build command `npm run build` and output directory `dist`.
5. Set Node 22 or current LTS and deploy.
6. Add `devtools.sortstooltech.com` under Pages > Custom domains and verify HTTPS.

### Wrangler CLI
```powershell
npm install -D wrangler
npx wrangler login
npm run build
npx wrangler pages deploy ./dist --project-name devtools-sortstooltech
```

If the project does not exist, create it in Cloudflare Dashboard > Workers & Pages before deploying.

## 2. Custom domain

1. Add `devtools.sortstooltech.com` in Cloudflare Pages > Custom domains.
2. In Cloudflare DNS, create a CNAME record named `devtools` targeting `devtools-sortstooltech.pages.dev`; then follow any additional records Cloudflare requests.
3. Confirm Universal SSL is active and HTTPS works.
4. Keep `PUBLIC_SITE_URL=https://devtools.sortstooltech.com` and redeploy after verifying DNS.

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
1. Add the URL-prefix property for `https://devtools.sortstooltech.com/`.
2. Verify with DNS TXT or Cloudflare integration.
3. Open Sitemaps and submit `sitemap-index.xml`.
4. Request indexing for the homepage and primary tool routes.

### Bing Webmaster Tools
1. Add and verify `https://devtools.sortstooltech.com/`.
2. Submit `https://devtools.sortstooltech.com/sitemap-index.xml`.
3. Import existing Google Search Console properties where available.

## 5. Enable analytics

1. In Cloudflare Dashboard, open Web Analytics and create a site for the production domain.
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
