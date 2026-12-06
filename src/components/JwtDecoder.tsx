import { useMemo, useState } from 'react';
import CopyButton from './CopyButton';
import { track } from './analytics';

const decode = (part: string) => {
  const base = part.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base.padEnd(Math.ceil(base.length / 4) * 4, '=');
  return JSON.stringify(
    JSON.parse(
      decodeURIComponent(
        Array.from(atob(padded))
          .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
          .join('')
      )
    ),
    null,
    2
  );
};

export default function JwtDecoder() {
  const sample =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFkYSIsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoxOTAwMDAwMDAwfQ.signature';
  const [jwt, setJwt] = useState(sample);

  const out = useMemo(() => {
    try {
      const p = jwt.trim().split('.');
      if (p.length !== 3) {
        return { header: '', payload: '', error: 'JWT must contain exactly three Base64URL segments separated by dots.' };
      }
      return { header: decode(p[0]), payload: decode(p[1]), error: '' };
    } catch {
      return { header: '', payload: '', error: 'Invalid JWT encoding or JSON payload.' };
    }
  }, [jwt]);

  let payload: any = {};
  try {
    payload = JSON.parse(out.payload);
  } catch {}
  const exp = typeof payload.exp === 'number' ? payload.exp : null;
  const now = Math.floor(Date.now() / 1000);
  const expired = exp !== null && now >= exp;
  const status = exp ? (expired ? 'Expired' : 'Valid / not expired') : 'No expiry';

  const fmt = (n: number | undefined) => (n ? new Date(n * 1000).toLocaleString() + '\nUTC: ' + new Date(n * 1000).toUTCString() : '');

  return (
    <div className="panel" style={{ padding: 16 }}>
      <div className="toolbar">
        <div className="toolbar-group">
          <button type="button" className="btn" onClick={() => setJwt(sample)}>
            Load Sample
          </button>
          <button type="button" className="btn" onClick={() => setJwt('')}>
            Clear
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className={`badge ${expired ? 'badge-err' : exp ? 'badge-ok' : ''}`}>{status}</span>
        </div>
      </div>

      <textarea
        value={jwt}
        onChange={(e) => setJwt(e.target.value)}
        placeholder="Paste eyJ… JWT"
        className="editor code"
        spellCheck={false}
        style={{ minHeight: 100 }}
      />

      {out.error ? (
        <p style={{ color: 'var(--err)', margin: '12px 0 0', fontSize: 13 }}>{out.error}</p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 12, marginTop: 14 }}>
          <section>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <h3 style={{ fontSize: 13, fontWeight: 600, margin: 0 }}>Header</h3>
            </div>
            <pre className="output-box code" style={{ margin: 0 }}>{out.header}</pre>
          </section>
          <section>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <h3 style={{ fontSize: 13, fontWeight: 600, margin: 0 }}>Payload</h3>
              <CopyButton text={out.payload} onCopy={() => track('copy_output', { tool: 'jwt_decoder' })} />
            </div>
            <pre className="output-box code" style={{ margin: 0 }}>{out.payload}</pre>
          </section>
        </div>
      )}

      {['iat', 'nbf', 'exp'].some((k) => payload[k] != null) && (
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--line)' }}>
          {['iat', 'nbf', 'exp'].map((k) =>
            payload[k] != null ? (
              <div key={k} style={{ fontSize: 12.5 }}>
                <div className="muted code" style={{ fontWeight: 600, marginBottom: 4 }}>{k}</div>
                <pre className="code" style={{ margin: 0, color: 'var(--ink)' }}>{fmt(payload[k])}</pre>
              </div>
            ) : null
          )}
        </div>
      )}
    </div>
  );
}
