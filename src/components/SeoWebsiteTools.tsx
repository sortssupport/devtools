import { useEffect, useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import type { ToolDefinition } from '../data/toolCatalog';

type Props = { tool: ToolDefinition };
type FormSubmitEvent = { preventDefault(): void };

function saveText(name: string, value: string, type = 'text/plain') {
  const blob = new Blob([value], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

function CopyButton({ value, label = 'Copy' }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return <button className="btn" type="button" onClick={async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }}>{copied ? 'Copied' : label}</button>;
}

function OutputActions({ value, filename, type }: { value: string; filename: string; type?: string }) {
  return <div className="toolbar-group"><CopyButton value={value} /><button className="btn" type="button" onClick={() => saveText(filename, value, type)}>Download</button></div>;
}

function TextArea({ label, value, onChange, rows = 8 }: { label: string; value: string; onChange: (value: string) => void; rows?: number }) {
  return <label className="tool-field">{label}<textarea className="editor code" rows={rows} value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}

function Field({ label, value, onChange, placeholder, type = 'text' }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; type?: string }) {
  return <label className="tool-field">{label}<input className="field-input" type={type} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} /></label>;
}

function MetaTagGenerator() {
  const [title, setTitle] = useState('A Practical Guide to Better Websites');
  const [description, setDescription] = useState('Learn practical ways to improve your website experience, search visibility, and performance with this step-by-step guide.');
  const [canonical, setCanonical] = useState('https://example.com/guides/better-websites');
  const [robots, setRobots] = useState('index, follow');
  const [author, setAuthor] = useState('');
  const [copied, setCopied] = useState(false);
  const [titlePixels, setTitlePixels] = useState(0);
  const [descriptionPixels, setDescriptionPixels] = useState(0);
  const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character] ?? character);
  const html = `<title>${escapeHtml(title)}</title>\n<meta name="description" content="${escapeHtml(description)}">\n<link rel="canonical" href="${escapeHtml(canonical)}">\n<meta name="robots" content="${escapeHtml(robots)}">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n${author ? `<meta name="author" content="${escapeHtml(author)}">` : ''}`.trim();
  const pixels = (value: string, font: string) => {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return 0;
    context.font = font;
    return Math.round(context.measureText(value).width);
  };
  useEffect(() => {
    setTitlePixels(pixels(title, '20px Arial'));
    setDescriptionPixels(pixels(description, '14px Arial'));
  }, [title, description]);
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 14 }}>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 12 }}>
      <Field label={`Title (${title.length} chars · ~${titlePixels}px)`} value={title} onChange={setTitle} />
      <Field label="Canonical URL" value={canonical} onChange={setCanonical} />
      <Field label="Author (optional)" value={author} onChange={setAuthor} />
      <label className="tool-field">Robots directive<select className="field-input" value={robots} onChange={(event) => setRobots(event.target.value)}><option>index, follow</option><option>noindex, follow</option><option>index, nofollow</option><option>noindex, nofollow</option></select></label>
    </div>
    <TextArea label={`Meta description (${description.length} chars · ~${descriptionPixels}px)`} value={description} onChange={setDescription} rows={3} />
    <section className="output-box" aria-label="Google search result preview">
      <div style={{ color: '#202124', fontSize: 14 }}>https://example.com › guides › better-websites</div>
      <div style={{ color: '#1a0dab', fontSize: 20, margin: '4px 0' }}>{title || 'Page title preview'}</div>
      <div style={{ color: '#4d5156', fontSize: 14 }}>{description || 'Page description preview'} <span className="muted">· {description.length} chars / {descriptionPixels}px</span></div>
    </section>
    <div className="toolbar"><strong>HTML head snippet</strong><OutputActions value={html} filename="meta-tags.html" type="text/html" /></div>
    <pre className="output-box code" style={{ margin: 0 }}>{html}</pre>
    <button className="btn btn-primary" type="button" onClick={async () => { await navigator.clipboard.writeText(html); setCopied(true); window.setTimeout(() => setCopied(false), 1400); }}>{copied ? 'Copied HTML' : 'Copy HTML'}</button>
  </div>;
}

type Audit = { label: string; status: 'pass' | 'warn' | 'fail'; detail: string };
function MetaAnalyzer() {
  const [source, setSource] = useState('');
  const [url, setUrl] = useState('');
  const [notice, setNotice] = useState('');
  const doc = useMemo(() => typeof DOMParser === 'undefined' ? null : new DOMParser().parseFromString(source, 'text/html'), [source]);
  const meta = (name: string) => doc?.querySelector(`meta[name="${name}"]`)?.getAttribute('content') ?? '';
  const property = (name: string) => doc?.querySelector(`meta[property="${name}"]`)?.getAttribute('content') ?? '';
  const audits: Audit[] = source.trim() && doc ? [
    { label: 'Title', status: doc.title.length >= 30 && doc.title.length <= 60 ? 'pass' : doc.title ? 'warn' : 'fail', detail: doc.title ? `${doc.title.length} characters` : 'Missing title element' },
    { label: 'Meta description', status: meta('description').length >= 70 && meta('description').length <= 160 ? 'pass' : meta('description') ? 'warn' : 'fail', detail: meta('description') ? `${meta('description').length} characters` : 'Missing description' },
    { label: 'Canonical', status: doc.querySelector('link[rel="canonical"]') ? 'pass' : 'warn', detail: doc.querySelector('link[rel="canonical"]')?.getAttribute('href') || 'No canonical link' },
    { label: 'Robots', status: meta('robots') ? 'pass' : 'warn', detail: meta('robots') || 'No explicit robots directive' },
    { label: 'Open Graph', status: property('og:title') && property('og:description') ? 'pass' : 'warn', detail: property('og:title') ? 'Title and description present' : 'Add og:title and og:description' },
    { label: 'Twitter Card', status: meta('twitter:card') ? 'pass' : 'warn', detail: meta('twitter:card') || 'No twitter:card' },
    { label: 'H1 heading', status: doc.querySelectorAll('h1').length === 1 ? 'pass' : doc.querySelectorAll('h1').length === 0 ? 'fail' : 'warn', detail: `${doc.querySelectorAll('h1').length} H1 elements` },
    { label: 'Viewport', status: meta('viewport') ? 'pass' : 'fail', detail: meta('viewport') || 'Missing viewport meta' },
    { label: 'HTML language', status: doc.documentElement.lang ? 'pass' : 'warn', detail: doc.documentElement.lang || 'Missing lang attribute' },
  ] : [];
  async function fetchUrl(event: FormSubmitEvent) {
    event.preventDefault();
    setNotice('');
    try {
      const response = await fetch(url);
      setSource(await response.text());
      setNotice(`Loaded ${response.url || url}.`);
    } catch {
      setNotice('The browser blocked this cross-origin request (CORS). Use View Source on the page and paste its HTML above.');
    }
  }
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
    <form className="toolbar" onSubmit={fetchUrl}><Field label="Try a URL (CORS-enabled sites only)" value={url} onChange={setUrl} placeholder="https://example.com" /><button className="btn" type="submit" disabled={!url}>Fetch</button></form>
    <p className="muted" style={{ margin: 0 }}>If fetching is blocked, paste the page’s View Source HTML below. The audit runs locally.</p>
    <TextArea label="Paste raw HTML or head source" value={source} onChange={setSource} rows={12} />
    {notice && <p role="status" className="muted">{notice}</p>}
    <div style={{ display: 'grid', gap: 8 }}>{audits.map((audit) => <div key={audit.label} className={`badge badge-${audit.status === 'pass' ? 'ok' : audit.status === 'fail' ? 'err' : ''}`} style={{ justifyContent: 'space-between', borderRadius: 8, padding: 10 }}><strong>{audit.status.toUpperCase()} · {audit.label}</strong><span>{audit.detail}</span></div>)}</div>
  </div>;
}

function SitemapGenerator() {
  const [domain, setDomain] = useState('https://example.com');
  const [input, setInput] = useState('/\n/about\n/guides/seo');
  const [lastmod, setLastmod] = useState('');
  const [changefreq, setChangefreq] = useState('');
  const [priority, setPriority] = useState('');
  const { xml, error, count } = useMemo(() => {
    const lines = input.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    try {
      const base = new URL(domain);
      const absolute = lines.map((line) => new URL(line, base).href);
      if (new Set(absolute).size !== absolute.length) throw new Error('Duplicate URLs found.');
      if (absolute.length > 50000) throw new Error('Sitemap limit is 50,000 URLs.');
      if (absolute.some((value) => new URL(value).protocol !== 'https:')) throw new Error('Sitemap URLs must use HTTPS.');
      const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;');
      return { xml: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${absolute.map((url) => `  <url>\n    <loc>${esc(url)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''}${changefreq ? `\n    <changefreq>${changefreq}</changefreq>` : ''}${priority ? `\n    <priority>${priority}</priority>` : ''}\n  </url>`).join('\n')}\n</urlset>`, error: '', count: absolute.length };
    } catch (reason) {
      return { xml: '', error: reason instanceof Error ? reason.message : 'Enter a valid base URL and URL list.', count: 0 };
    }
  }, [domain, input, lastmod, changefreq, priority]);
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
    <Field label="Base domain (used for relative paths)" value={domain} onChange={setDomain} />
    <TextArea label="URLs or paths (one per line)" value={input} onChange={setInput} rows={8} />
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 10 }}>
      <Field label="lastmod (optional)" type="date" value={lastmod} onChange={setLastmod} />
      <label className="tool-field">changefreq<select className="field-input" value={changefreq} onChange={(e) => setChangefreq(e.target.value)}><option value="">Omit</option>{['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never'].map((x) => <option key={x}>{x}</option>)}</select></label>
      <Field label="priority (0.0–1.0)" type="number" value={priority} onChange={(value) => setPriority(value === '' || (+value >= 0 && +value <= 1) ? value : priority)} />
    </div>
    {error && <p role="alert" style={{ color: 'var(--err)' }}>{error}</p>}
    <div className="toolbar"><span>{count ? `${count} URL(s) · valid XML structure` : 'Add valid URLs to generate XML'}</span><OutputActions value={xml} filename="sitemap.xml" type="application/xml" /></div>
    <pre className="output-box code" style={{ minHeight: 120, margin: 0 }}>{xml || 'Sitemap preview appears here.'}</pre>
  </div>;
}

function RobotsGenerator() {
  const [agent, setAgent] = useState('*');
  const [allow, setAllow] = useState('/');
  const [disallow, setDisallow] = useState('/private/');
  const [delay, setDelay] = useState('');
  const [sitemap, setSitemap] = useState('https://example.com/sitemap.xml');
  const lines = [`User-agent: ${agent}`, ...allow.split(/\r?\n/).filter(Boolean).map((path) => `Allow: ${path}`), ...disallow.split(/\r?\n/).filter(Boolean).map((path) => `Disallow: ${path}`), ...(delay ? [`Crawl-delay: ${delay}`] : []), ...(sitemap ? [`Sitemap: ${sitemap}`] : [])];
  const preview = `${lines.join('\n')}\n`;
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
    <label className="tool-field">User-agent preset<select className="field-input" value={agent} onChange={(e) => setAgent(e.target.value)}>{['*', 'Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot'].map((x) => <option key={x}>{x}</option>)}</select></label>
    <TextArea label="Allow paths (one per line)" value={allow} onChange={setAllow} rows={3} />
    <TextArea label="Disallow paths (one per line)" value={disallow} onChange={setDisallow} rows={3} />
    <Field label="Crawl-delay in seconds (optional)" value={delay} onChange={setDelay} type="number" />
    <Field label="Sitemap URL (optional)" value={sitemap} onChange={setSitemap} placeholder="https://example.com/sitemap.xml" />
    <div className="toolbar"><strong>robots.txt preview</strong><OutputActions value={preview} filename="robots.txt" /></div>
    <pre className="output-box code" style={{ margin: 0 }}>{preview}</pre>
  </div>;
}

function SitemapValidator() {
  const [xml, setXml] = useState('');
  const [url, setUrl] = useState('');
  const [notice, setNotice] = useState('');
  const result = useMemo(() => {
    if (!xml.trim()) return null;
    if (typeof DOMParser === 'undefined') return { errors: [], warnings: [] };
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.querySelector('parsererror')) return { errors: ['XML syntax error: ' + (doc.querySelector('parsererror')?.textContent?.trim() || 'Unable to parse XML')], warnings: [] };
    const root = doc.documentElement;
    const isIndex = root.localName === 'sitemapindex';
    const isUrlset = root.localName === 'urlset';
    const errors: string[] = [];
    const warnings: string[] = [];
    if (!isIndex && !isUrlset) errors.push('Root element must be <urlset> or <sitemapindex>.');
    if (root.namespaceURI !== 'http://www.sitemaps.org/schemas/sitemap/0.9') errors.push('Missing or incorrect sitemap namespace.');
    const elements = Array.from(doc.getElementsByTagNameNS('*', isIndex ? 'sitemap' : 'url'));
    if (elements.length > 50000) errors.push('The file exceeds the 50,000 entry limit.');
    const seen = new Set<string>();
    for (const element of elements) {
      const loc = element.getElementsByTagNameNS('*', 'loc')[0]?.textContent?.trim() || '';
      try {
        const parsed = new URL(loc);
        if (parsed.protocol !== 'https:') errors.push(`Location must use HTTPS: ${loc}`);
        if (seen.has(loc)) errors.push(`Duplicate location: ${loc}`);
        seen.add(loc);
      } catch { errors.push(`Invalid URL in <loc>: ${loc || '(empty)'}`); }
      const lastmod = element.getElementsByTagNameNS('*', 'lastmod')[0]?.textContent?.trim();
      if (lastmod && (!/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)?)?$/.test(lastmod) || Number.isNaN(Date.parse(lastmod)))) warnings.push(`Invalid ISO-8601 <lastmod>: ${lastmod}`);
      const priority = element.getElementsByTagNameNS('*', 'priority')[0]?.textContent?.trim();
      if (priority && (!Number.isFinite(Number(priority)) || Number(priority) < 0 || Number(priority) > 1)) errors.push(`Priority must be between 0.0 and 1.0: ${priority}`);
    }
    if (!elements.length) warnings.push('No <url> or <sitemap> entries were found.');
    return { errors, warnings };
  }, [xml]);
  async function fetchXml(event: FormSubmitEvent) {
    event.preventDefault();
    setNotice('');
    try { const response = await fetch(url); if (!response.ok) throw new Error(`HTTP ${response.status}`); setXml(await response.text()); setNotice('Sitemap response loaded for local validation.'); }
    catch { setNotice('URL fetch failed or was blocked by CORS. Paste the sitemap XML content instead.'); }
  }
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
    <form className="toolbar" onSubmit={fetchXml}><Field label="Try fetch URL (CORS-enabled only)" value={url} onChange={setUrl} placeholder="https://example.com/sitemap.xml" /><button className="btn" type="submit" disabled={!url}>Fetch XML</button></form>
    <TextArea label="Paste sitemap or sitemap-index XML" value={xml} onChange={setXml} rows={12} />
    {notice && <p role="status" className="muted">{notice}</p>}
    {result && <div role="status"><p className={result.errors.length ? 'badge badge-err' : 'badge badge-ok'}>{result.errors.length ? `${result.errors.length} error(s)` : 'XML structure valid'}</p>{[...result.errors, ...result.warnings].map((item, index) => <p key={`${item}-${index}`} style={{ color: result.errors.includes(item) ? 'var(--err)' : 'var(--muted)' }}>{result.errors.includes(item) ? 'FAIL' : 'WARN'} · {item}</p>)}</div>}
  </div>;
}

const schemaFields: Record<string, string[]> = {
  Article: ['headline', 'description', 'author', 'datePublished', 'image'],
  BlogPosting: ['headline', 'description', 'author', 'datePublished', 'image'],
  FAQPage: ['question', 'answer'],
  Product: ['name', 'description', 'image', 'brand', 'sku', 'price', 'priceCurrency'],
  Organization: ['name', 'url', 'logo', 'email'],
  LocalBusiness: ['name', 'url', 'telephone', 'streetAddress', 'addressLocality', 'addressCountry'],
  BreadcrumbList: ['item1Name', 'item1Url', 'item2Name', 'item2Url'],
  SoftwareApplication: ['name', 'description', 'applicationCategory', 'operatingSystem', 'url', 'price'],
};
function SchemaGenerator() {
  const [type, setType] = useState('Article');
  const [values, setValues] = useState<Record<string, string>>({});
  const keys = schemaFields[type];
  const data: Record<string, unknown> = { '@context': 'https://schema.org', '@type': type };
  if (type === 'FAQPage') data.mainEntity = values.question ? [{ '@type': 'Question', name: values.question, acceptedAnswer: { '@type': 'Answer', text: values.answer || '' } }] : [];
  else if (type === 'BreadcrumbList') data.itemListElement = [1, 2].filter((i) => values[`item${i}Name`]).map((i) => ({ '@type': 'ListItem', position: i, name: values[`item${i}Name`], item: values[`item${i}Url`] }));
  else {
    keys.forEach((key) => {
      if (!values[key] || ['price', 'priceCurrency', 'brand', 'streetAddress', 'addressLocality', 'addressCountry'].includes(key)) return;
      if (key === 'author' && ['Article', 'BlogPosting'].includes(type)) data.author = { '@type': 'Person', name: values.author };
      else if (key === 'applicationCategory' || key === 'operatingSystem' || key === 'headline' || key === 'description' || key === 'datePublished' || key === 'image' || key === 'name' || key === 'url' || key === 'logo' || key === 'email' || key === 'telephone' || key === 'sku') data[key] = values[key];
    });
    if (type === 'Product' && values.brand) data.brand = { '@type': 'Brand', name: values.brand };
    if (type === 'Product' && values.price) data.offers = { '@type': 'Offer', price: values.price, priceCurrency: values.priceCurrency || 'USD' };
    if (type === 'SoftwareApplication' && values.price) data.offers = { '@type': 'Offer', price: values.price, priceCurrency: 'USD' };
    if (type === 'LocalBusiness') {
      const address: Record<string, string> = {};
      if (values.streetAddress) address.streetAddress = values.streetAddress;
      if (values.addressLocality) address.addressLocality = values.addressLocality;
      if (values.addressCountry) address.addressCountry = values.addressCountry;
      if (Object.keys(address).length) data.address = { '@type': 'PostalAddress', ...address };
    }
  }
  const output = `<script type="application/ld+json">\n${JSON.stringify(data, null, 2).replace(/</g, '\\u003c')}\n</script>`;
  let valid = true;
  try { JSON.parse(JSON.stringify(data)); } catch { valid = false; }
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
    <label className="tool-field">Schema type<select className="field-input" value={type} onChange={(e) => { setType(e.target.value); setValues({}); }}>{Object.keys(schemaFields).map((x) => <option key={x}>{x}</option>)}</select></label>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 10 }}>{keys.map((key) => <Field key={key} label={key} value={values[key] || ''} onChange={(value) => setValues((current) => ({ ...current, [key]: value }))} />)}</div>
    <span className={valid ? 'badge badge-ok' : 'badge badge-err'}>{valid ? 'Valid JSON-LD syntax' : 'Invalid JSON'}</span>
    <div className="toolbar"><strong>Generated snippet</strong><OutputActions value={output} filename="structured-data.html" type="text/html" /></div><pre className="output-box code" style={{ margin: 0 }}>{output}</pre>
  </div>;
}

function OpenGraphGenerator() {
  const [url, setUrl] = useState('https://example.com/article');
  const [title, setTitle] = useState('A Practical Guide to Better Websites');
  const [description, setDescription] = useState('Practical steps to make websites more useful, discoverable, and fast.');
  const [image, setImage] = useState('https://example.com/preview.jpg');
  const [siteName, setSiteName] = useState('Example');
  const escapeAttribute = (value: string) => value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character] ?? character);
  const html = `<meta property="og:type" content="website">\n<meta property="og:url" content="${escapeAttribute(url)}">\n<meta property="og:title" content="${escapeAttribute(title)}">\n<meta property="og:description" content="${escapeAttribute(description)}">\n<meta property="og:image" content="${escapeAttribute(image)}">\n<meta property="og:site_name" content="${escapeAttribute(siteName)}">\n<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:title" content="${escapeAttribute(title)}">\n<meta name="twitter:description" content="${escapeAttribute(description)}">\n<meta name="twitter:image" content="${escapeAttribute(image)}">`;
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 10 }}><Field label="Page URL" value={url} onChange={setUrl} /><Field label="Title" value={title} onChange={setTitle} /><Field label="Image URL" value={image} onChange={setImage} /><Field label="Site name" value={siteName} onChange={setSiteName} /></div>
    <TextArea label="Description" value={description} onChange={setDescription} rows={3} />
    <div className="output-box" style={{ maxWidth: 520, overflow: 'hidden' }}><img src={image} alt="" style={{ width: '100%', maxHeight: 220, objectFit: 'cover' }} onError={(event) => { event.currentTarget.style.display = 'none'; }} /><strong>{title}</strong><p className="muted">{description}</p><small>{url} · Facebook / LinkedIn / X preview</small></div>
    <div className="toolbar"><strong>Social metadata</strong><OutputActions value={html} filename="social-meta.html" type="text/html" /></div><pre className="output-box code" style={{ margin: 0 }}>{html}</pre>
  </div>;
}

function KeywordDensity() {
  const [text, setText] = useState('');
  const [target, setTarget] = useState('');
  const [stops, setStops] = useState(true);
  const stopWords = new Set('a an and are as at be by for from in is it of on or that the this to was with'.split(' '));
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const rows = new Map<string, number>();
  const keyword = target.trim().toLowerCase();
  words.forEach((_, index) => {
    for (let size = 1; size <= 3; size += 1) {
      const phraseWords = words.slice(index, index + size);
      if (phraseWords.length !== size) continue;
      const phrase = phraseWords.join(' ');
      if (keyword && !phrase.includes(keyword)) continue;
      if (size === 1 && stops && stopWords.has(phrase)) continue;
      rows.set(phrase, (rows.get(phrase) || 0) + 1);
    }
  });
  const sorted = [...rows].sort((a, b) => b[1] - a[1]).slice(0, 60);
  const frequent = sorted.filter(([, count]) => count / Math.max(words.length, 1) > 0.04);
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
    <TextArea label="Article or page text" value={text} onChange={setText} rows={9} />
    <div className="toolbar"><Field label="Optional target keyword filter" value={target} onChange={setTarget} placeholder="e.g. website" /><label><input type="checkbox" checked={stops} onChange={(e) => setStops(e.target.checked)} /> Hide common stop words</label><span>{words.length} words</span></div>
    {frequent.length > 0 && <p className="badge badge-err">Review unusually repeated phrases: {frequent.map(([phrase]) => phrase).join(', ')}</p>}
    <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}><thead><tr><th>Word / phrase</th><th>Occurrences</th><th>Density (of words)</th></tr></thead><tbody>{sorted.map(([phrase, count]) => <tr key={phrase}><td>{phrase}</td><td>{count}</td><td>{(count / Math.max(words.length, 1) * 100).toFixed(2)}%</td></tr>)}</tbody></table></div>
  </div>;
}

function visibleText(input: string) {
  if (!input.trim()) return { text: '', doc: null as Document | null };
  if (typeof DOMParser === 'undefined') return { text: input, doc: null as Document | null };
  const doc = new DOMParser().parseFromString(input, 'text/html');
  doc.querySelectorAll('script,style,noscript,template').forEach((el) => el.remove());
  return { text: doc.body.textContent || '', doc };
}
function WebsiteWordCounter() {
  const [input, setInput] = useState('');
  const [url, setUrl] = useState('');
  const [baseUrl, setBaseUrl] = useState('https://example.com');
  const [notice, setNotice] = useState('');
  const parsed = useMemo(() => visibleText(input), [input]);
  const words = parsed.text.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) ?? [];
  const links = Array.from(parsed.doc?.querySelectorAll('a[href]') ?? []);
  const internal = links.filter((link) => { try { return new URL(link.getAttribute('href') || '', baseUrl).origin === new URL(baseUrl).origin; } catch { return false; } }).length;
  async function fetchUrl(event: FormSubmitEvent) {
    event.preventDefault();
    try { const response = await fetch(url); setInput(await response.text()); setNotice('URL loaded. Counts are based on the received HTML.'); }
    catch { setNotice('URL fetch blocked or unavailable. Paste the page HTML or visible text instead.'); }
  }
  const headings = Array.from({ length: 6 }, (_, index) => `H${index + 1}`).map((tag) => ({ tag, count: parsed.doc?.querySelectorAll(tag.toLowerCase()).length || 0 }));
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
    <form className="toolbar" onSubmit={fetchUrl}><Field label="Try fetch URL (CORS-enabled only)" value={url} onChange={setUrl} placeholder="https://example.com" /><button className="btn" type="submit" disabled={!url}>Fetch</button></form>
    <Field label="Base URL for internal-link counts" value={baseUrl} onChange={setBaseUrl} placeholder="https://example.com/" />
    <TextArea label="Paste full page HTML or visible text" value={input} onChange={setInput} rows={10} />
    {notice && <p role="status" className="muted">{notice}</p>}
    <div className="case-result-grid">{[['Visible words', words.length], ['Characters', parsed.text.length], ['Links', links.length], ['Internal links', internal], ['External links', links.length - internal], ['Reading time', `${Math.ceil(words.length / 200)} min`]].map(([label, count]) => <div className="badge" key={label}><strong>{label}</strong> {count}</div>)}</div>
    <p>Headings: {headings.map(({ tag, count }) => `${tag} ${count}`).join(' · ')}</p>
  </div>;
}

function BrokenLinks() {
  const [html, setHtml] = useState('');
  const [baseUrl, setBaseUrl] = useState('https://example.com');
  const [statuses, setStatuses] = useState<Record<string, string>>({});
  const [checking, setChecking] = useState(false);
  const links = useMemo(() => {
    if (!html.trim()) return [];
    if (typeof DOMParser === 'undefined') return [];
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const seen = new Set<string>();
    return Array.from(doc.querySelectorAll('a')).map((anchor) => {
      const href = anchor.getAttribute('href') || '';
      let resolved = href;
      let issue = '';
      try { resolved = href ? new URL(href, baseUrl).href : ''; } catch { issue = 'Malformed URL'; }
      if (!href) issue = 'Empty href';
      else if (href === '#') issue = 'Empty fragment link';
      else if (/^javascript:/i.test(href)) issue = 'JavaScript URL';
      else if (seen.has(resolved)) issue = 'Duplicate anchor';
      if (resolved) seen.add(resolved);
      if (anchor.target === '_blank' && !/\bnoopener\b/i.test(anchor.rel)) issue ||= 'target=_blank missing rel=noopener';
      if (resolved.startsWith('http:') && /^https:/i.test(baseUrl)) issue ||= 'Mixed HTTP content';
      return { href, resolved, issue, label: anchor.textContent?.trim() || '(no anchor text)' };
    });
  }, [html, baseUrl]);
  async function checkLinks() {
    setChecking(true);
    const checked: Record<string, string> = {};
    for (const link of links.filter((item) => /^https?:/i.test(item.resolved)).slice(0, 25)) {
      try {
        let response: Response;
        try {
          response = await fetch(link.resolved, { method: 'HEAD', mode: 'cors' });
        } catch {
          response = await fetch(link.resolved, { method: 'GET', mode: 'cors' });
        }
        if (response.status === 405 || response.status === 501) response = await fetch(link.resolved, { method: 'GET', mode: 'cors' });
        checked[link.resolved] = `${response.status} ${response.statusText || ''}`.trim();
      } catch { checked[link.resolved] = 'Blocked by CORS or network'; }
    }
    setStatuses(checked);
    setChecking(false);
  }
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
    <Field label="Base URL for relative links" value={baseUrl} onChange={setBaseUrl} />
    <TextArea label="Paste page HTML" value={html} onChange={setHtml} rows={10} />
    <div className="toolbar"><span>{links.length} links found · live checks limited to first 25 HTTP(S) links</span><button className="btn" type="button" disabled={!links.length || checking} onClick={checkLinks}>{checking ? 'Checking…' : 'Check HTTP status'}</button></div>
    <p className="muted">Browser CORS may hide cross-origin status. Use link checking only for sites you are authorized to inspect.</p>
    <div style={{ display: 'grid', gap: 6 }}>{links.map((link, index) => <div className="output-box" key={`${link.resolved}-${index}`}><strong>{link.label}</strong> · <span className="code">{link.href || '(empty)'}</span><p style={{ margin: '4px 0' }}>{link.issue && <span className="badge badge-err">{link.issue}</span>} {statuses[link.resolved] && <span className="badge">{statuses[link.resolved]}</span>}</p></div>)}</div>
  </div>;
}

function PerformanceChecker() {
  const [url, setUrl] = useState('');
  const [html, setHtml] = useState('');
  const [har, setHar] = useState('');
  const [notice, setNotice] = useState('');
  const [timing, setTiming] = useState('');
  const [started, setStarted] = useState<number | null>(null);
  const page = useMemo(() => visibleText(html).doc, [html]);
  const scripts = page?.querySelectorAll('script[src]').length || 0;
  const blocking = page?.querySelectorAll('script:not([async]):not([defer]),link[rel="stylesheet"]:not([media="print"])').length || 0;
  const images = Array.from(page?.querySelectorAll('img') ?? []);
  const largeImages = images.filter((img) => !img.hasAttribute('loading') || !img.hasAttribute('width') || !img.hasAttribute('height')).length;
  async function runTiming(event: FormSubmitEvent) {
    event.preventDefault();
    setTiming('');
    setNotice('');
    const requestStarted = performance.now();
    setStarted(requestStarted);
    try {
      const response = await fetch(url, { mode: 'cors', cache: 'no-store' });
      const body = await response.arrayBuffer();
      const elapsed = Math.round(performance.now() - requestStarted);
      const entry = performance.getEntriesByName(response.url || url).filter((item): item is PerformanceResourceTiming => item.entryType === 'resource').pop();
      const timing = (start: number, end: number) => start > 0 && end > 0 ? `${Math.round(end - start)} ms` : 'n/a';
      const detail = entry
        ? ` · TTFB ${timing(entry.requestStart, entry.responseStart)} · DNS ${timing(entry.domainLookupStart, entry.domainLookupEnd)} · TLS ${entry.secureConnectionStart ? timing(entry.secureConnectionStart, entry.connectEnd) : 'n/a'}`
        : '';
      setTiming(`HTTP ${response.status} · ${elapsed} ms total · ${body.byteLength.toLocaleString()} response bytes${detail}`);
      setNotice('Browser fetch succeeded. Cross-origin DNS/TLS timing may not be exposed.');
    } catch { setNotice('Browser timing fetch blocked by CORS. Paste HTML or a HAR JSON export for source analysis.'); }
    finally { setStarted(null); }
  }
  let harSummary = '';
  if (har.trim()) {
    try {
      const parsed = JSON.parse(har);
      const entries = parsed.log?.entries;
      if (Array.isArray(entries)) harSummary = `${entries.length} HAR requests · ${entries.reduce((sum: number, entry: { response?: { content?: { size?: number }; bodySize?: number } }) => sum + (entry.response?.content?.size || entry.response?.bodySize || 0), 0).toLocaleString()} reported response bytes`;
      else harSummary = 'Valid JSON; no HAR log.entries array found.';
    } catch { harSummary = 'HAR input is not valid JSON.'; }
  }
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
    <form className="toolbar" onSubmit={runTiming}><Field label="Live browser fetch (CORS-enabled only)" value={url} onChange={setUrl} placeholder="https://example.com" /><button className="btn" type="submit" disabled={!url || started !== null}>{started === null ? 'Measure' : 'Measuring…'}</button></form>
    {timing && <p className="badge badge-ok">{timing}</p>}{notice && <p className="muted" role="status">{notice}</p>}
    <TextArea label="Paste HTML source for local inspection" value={html} onChange={setHtml} rows={8} />
    {html && <div className="case-result-grid">{[['HTML bytes', new TextEncoder().encode(html).length], ['External scripts', scripts], ['Potential render blockers', blocking], ['Images to review', largeImages], ['Inline CSS bytes', new TextEncoder().encode(Array.from(page?.querySelectorAll('style') ?? []).map((s) => s.textContent || '').join('')).length]].map(([label, value]) => <div className="badge" key={label}><strong>{label}</strong> {value}</div>)}</div>}
    <TextArea label="Optional HAR JSON" value={har} onChange={setHar} rows={5} />{har && <p>{harSummary}</p>}
    <p className="muted">Optimization ideas: defer non-critical scripts, reduce render-blocking CSS, set explicit image dimensions, lazy-load below-fold images, and validate field Core Web Vitals separately.</p>
  </div>;
}

export default function SeoWebsiteTools({ tool }: Props) {
  const tools: Record<string, () => ReactElement> = {
    'meta-tag-generator': MetaTagGenerator,
    'meta-tag-analyzer': MetaAnalyzer,
    'sitemap-generator': SitemapGenerator,
    'robots-generator': RobotsGenerator,
    'sitemap-validator': SitemapValidator,
    'schema-generator': SchemaGenerator,
    'open-graph-generator': OpenGraphGenerator,
    'keyword-density': KeywordDensity,
    'website-word-counter': WebsiteWordCounter,
    'broken-link-checker': BrokenLinks,
    'website-speed-checker': PerformanceChecker,
  };
  const Component = tools[tool.id];
  return Component ? <Component /> : <p role="alert">This SEO tool is not configured.</p>;
}
