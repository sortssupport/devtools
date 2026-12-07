import { useMemo, useState } from 'react';

type Header = { name: string; value: string };
const statuses = [
  [100, 'Continue', 'The server received the request headers; the client may send the body.'],
  [101, 'Switching Protocols', 'The server is switching protocols as requested.'],
  [102, 'Processing', 'The server is processing a request but has not finished.'],
  [103, 'Early Hints', 'The server sends preliminary headers before the final response.'],
  [200, 'OK', 'The request succeeded.'],
  [201, 'Created', 'The request succeeded and created a resource.'],
  [202, 'Accepted', 'The request was accepted but processing is not complete.'],
  [203, 'Non-Authoritative Information', 'The response metadata came from a transforming proxy.'],
  [204, 'No Content', 'The request succeeded with no response body.'],
  [205, 'Reset Content', 'The client should reset the view that submitted the request.'],
  [206, 'Partial Content', 'The server returned the requested range of a resource.'],
  [207, 'Multi-Status', 'The response contains results for multiple operations.'],
  [208, 'Already Reported', 'A WebDAV binding was already included in the response.'],
  [226, 'IM Used', 'The response represents a delta applied to the current resource.'],
  [300, 'Multiple Choices', 'Multiple representations are available.'],
  [301, 'Moved Permanently', 'The resource has a permanent new URL.'],
  [302, 'Found', 'The resource is temporarily available at another URL.'],
  [303, 'See Other', 'The client should retrieve another URL with GET.'],
  [304, 'Not Modified', 'A conditional request can use its cached representation.'],
  [307, 'Temporary Redirect', 'The client should repeat the request at another URL without changing method.'],
  [308, 'Permanent Redirect', 'The resource has a permanent URL and the method should be preserved.'],
  [400, 'Bad Request', 'The server could not parse or validate the request.'],
  [401, 'Unauthorized', 'Authentication is required or failed.'],
  [402, 'Payment Required', 'Reserved for future use; some services define their own meaning.'],
  [403, 'Forbidden', 'The server understood the request but refuses it.'],
  [404, 'Not Found', 'The requested resource was not found.'],
  [405, 'Method Not Allowed', 'The method is not supported for this resource.'],
  [406, 'Not Acceptable', 'No response representation matches the request preferences.'],
  [407, 'Proxy Authentication Required', 'The client must authenticate with a proxy.'],
  [408, 'Request Timeout', 'The server timed out waiting for the request.'],
  [409, 'Conflict', 'The request conflicts with the current resource state.'],
  [410, 'Gone', 'The resource is no longer available and this may be permanent.'],
  [411, 'Length Required', 'The server requires a Content-Length header.'],
  [412, 'Precondition Failed', 'A request precondition evaluated to false.'],
  [413, 'Content Too Large', 'The request body exceeds the server limit.'],
  [414, 'URI Too Long', 'The request target is longer than the server accepts.'],
  [415, 'Unsupported Media Type', 'The request media type is not supported.'],
  [416, 'Range Not Satisfiable', 'The requested byte range cannot be served.'],
  [417, 'Expectation Failed', 'The server cannot satisfy the Expect header.'],
  [418, "I'm a teapot", 'An April Fools status code retained by some implementations.'],
  [421, 'Misdirected Request', 'The request was sent to a server that cannot produce a response.'],
  [422, 'Unprocessable Content', 'The request syntax is valid but its instructions cannot be processed.'],
  [423, 'Locked', 'The resource is locked.'],
  [424, 'Failed Dependency', 'A request failed because a related operation failed.'],
  [425, 'Too Early', 'The server is unwilling to risk processing a replayable request.'],
  [426, 'Upgrade Required', 'The client must switch to a different protocol.'],
  [428, 'Precondition Required', 'The server requires a conditional request.'],
  [429, 'Too Many Requests', 'The client sent too many requests in a given time.'],
  [431, 'Request Header Fields Too Large', 'The request headers are too large.'],
  [451, 'Unavailable For Legal Reasons', 'The resource is unavailable for legal reasons.'],
  [500, 'Internal Server Error', 'The server encountered an unexpected condition.'],
  [501, 'Not Implemented', 'The server does not support the request functionality.'],
  [502, 'Bad Gateway', 'A gateway received an invalid upstream response.'],
  [503, 'Service Unavailable', 'The server is temporarily unable to handle the request.'],
  [504, 'Gateway Timeout', 'A gateway did not receive an upstream response in time.'],
  [505, 'HTTP Version Not Supported', 'The server does not support the request HTTP version.'],
  [507, 'Insufficient Storage', 'The server cannot store the representation needed to complete the request.'],
  [508, 'Loop Detected', 'The server detected an infinite loop while processing the request.'],
  [510, 'Not Extended', 'Further extensions to the request are required.'],
  [511, 'Network Authentication Required', 'The client needs to authenticate to gain network access.'],
] as const;

const cacheHelp: Record<string, string> = {
  'max-age': 'Freshness lifetime in seconds for a shared or private cache.',
  's-maxage': 'Freshness lifetime for shared caches; overrides max-age there.',
  'no-cache': 'Revalidate before reusing a stored response; it does not mean do not store.',
  'no-store': 'Do not store this request or response in caches.',
  private: 'Do not store the response in a shared cache.',
  public: 'The response may be stored by shared caches when otherwise cacheable.',
  immutable: 'The representation is not expected to change while fresh.',
  'must-revalidate': 'Revalidate stale content before reuse.',
  'stale-while-revalidate': 'May serve stale content while refreshing in the background.',
};
const cspHelp: Record<string, string> = {
  'default-src': 'Fallback source list for fetch directives without a more specific policy.',
  'script-src': 'Allowed JavaScript sources; nonces or hashes are generally safer than broad host lists.',
  'style-src': 'Allowed stylesheet sources.',
  'img-src': 'Allowed image sources.',
  'connect-src': 'Allowed fetch, XHR, WebSocket, and EventSource destinations.',
  'font-src': 'Allowed font sources.',
  'object-src': 'Allowed plugin object sources; object-src none is a common hardening choice.',
  'frame-ancestors': 'Controls which parent pages may embed this response.',
  'base-uri': 'Restricts URLs accepted by the document base element.',
  'form-action': 'Restricts where forms may submit.',
  'upgrade-insecure-requests': 'Instructs the browser to upgrade insecure resource URLs.',
  'report-uri': 'Legacy CSP violation reporting endpoint.',
  'report-to': 'Reporting API group for CSP violation reports.',
};

function parseHeaders(raw: string) {
  const lines = raw.split(/\r?\n/);
  let statusLine = '';
  const headers: Header[] = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    if (!statusLine && /^HTTP\/\S+\s+\d{3}/i.test(line.trim())) { statusLine = line.trim(); continue; }
    const colon = line.indexOf(':');
    if (colon > 0) headers.push({ name: line.slice(0, colon).trim(), value: line.slice(colon + 1).trim() });
  }
  return { statusLine, headers };
}

function explainHeader(header: Header) {
  const name = header.name.toLowerCase();
  if (name === 'cache-control') {
    return header.value.split(',').map((part) => {
      const [key, ...value] = part.trim().split('=');
      const directive = key.toLowerCase();
      return `${key}${value.length ? `=${value.join('=')}` : ''}: ${cacheHelp[directive] ?? 'Cache directive; check the relevant HTTP cache behavior for its scope.'}`;
    });
  }
  if (name === 'content-security-policy' || name === 'content-security-policy-report-only') {
    return header.value.split(';').map((part) => {
      const [key, ...value] = part.trim().split(/\s+/);
      return `${key}: ${cspHelp[key.toLowerCase()] ?? 'CSP directive that restricts a browser capability or resource.'}${value.length ? ` Values: ${value.join(' ')}` : ''}`;
    }).filter(Boolean);
  }
  if (name.startsWith('access-control-')) {
    const meanings: Record<string, string> = {
      'access-control-allow-origin': 'Origins permitted to read the response.',
      'access-control-allow-methods': 'Methods permitted for a cross-origin request.',
      'access-control-allow-headers': 'Request headers permitted during CORS checks.',
      'access-control-allow-credentials': 'Whether credentials may accompany a cross-origin request.',
      'access-control-expose-headers': 'Response headers exposed to browser JavaScript.',
      'access-control-max-age': 'How long a preflight result may be cached, in seconds.',
      'access-control-request-method': 'Method requested by the browser during preflight.',
      'access-control-request-headers': 'Headers requested by the browser during preflight.',
    };
    return [`${meanings[name] ?? 'CORS policy header.'} Value: ${header.value}`];
  }
  if (name === 'set-cookie') {
    const attributes = header.value.split(';').slice(1).map((item) => item.trim());
    const lower = attributes.map((item) => item.toLowerCase());
    return [
      `Secure: ${lower.includes('secure') ? 'present; send only over secure connections' : 'missing'}`,
      `HttpOnly: ${lower.includes('httponly') ? 'present; hidden from document JavaScript' : 'missing'}`,
      `SameSite: ${attributes.find((item) => item.toLowerCase().startsWith('samesite='))?.split('=')[1] ?? 'not specified'}`,
      ...attributes.filter((item) => /^(path|domain|expires|max-age|partitioned)=?/i.test(item)).map((item) => `Attribute: ${item}`),
    ];
  }
  return [];
}

export default function HttpStatusHeaders() {
  const [raw, setRaw] = useState(`HTTP/1.1 200 OK
Cache-Control: public, max-age=3600
Content-Security-Policy: default-src 'self'; object-src 'none'
Access-Control-Allow-Origin: https://example.com
Set-Cookie: session=abc; HttpOnly; Secure; SameSite=Lax`);
  const [search, setSearch] = useState('');
  const parsed = useMemo(() => parseHeaders(raw), [raw]);
  const filteredStatuses = statuses.filter(([code, name, description]) => `${code} ${name} ${description}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="panel tool-workspace http-workspace" style={{ display: 'grid', gap: 16 }}>
      <section>
        <h2 className="tool-section-title">HTTP header inspector</h2>
        <label className="tool-field">Raw request or response headers
          <textarea className="editor code" rows={8} value={raw} onChange={(event) => setRaw(event.target.value)} aria-label="Raw HTTP headers" spellCheck={false} />
        </label>
        {parsed.statusLine && <p className="muted" style={{ margin: '8px 0 0', fontSize: 12 }}>Status line: <code>{parsed.statusLine}</code></p>}
        {!parsed.headers.length && <p className="muted" style={{ margin: '8px 0 0', fontSize: 12 }}>No headers found yet. Paste one header per line.</p>}
        <div className="http-header-results">
          {parsed.headers.map((header, index) => {
            const explanations = explainHeader(header);
            return <article className="http-header-card" key={`${header.name}-${index}`}>
              <strong>{header.name}</strong><code>{header.value}</code>
              {explanations.map((line) => <p className="muted" key={line}>{line}</p>)}
            </article>;
          })}
        </div>
      </section>
      <section>
        <h2 className="tool-section-title">HTTP status code reference</h2>
        <input className="field-input" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search code, name, or meaning..." aria-label="Search HTTP status codes" />
        <div className="http-status-list" role="list">
          {filteredStatuses.map(([code, name, description]) => (
            <article className="http-status-row" role="listitem" key={code}>
              <strong className="code">{code}</strong><span><b>{name}</b><small>{description}</small></span>
            </article>
          ))}
          {!filteredStatuses.length && <p className="muted">No matching status codes.</p>}
        </div>
      </section>
    </div>
  );
}
