import { useMemo, useState } from 'react';
import { diffJson, diffLines } from 'diff';
import { track } from './analytics';

export default function JsonDiff() {
  const [a, setA] = useState('{\n  "name": "Parser",\n  "version": 1\n}');
  const [b, setB] = useState('{\n  "name": "DevTools",\n  "version": 2\n}');
  const [normalize, setNormalize] = useState(true);
  const [mode, setMode] = useState<'json' | 'text'>('json');

  const parts = useMemo(() => {
    if (mode === 'text') return diffLines(a, b);
    try {
      let x = JSON.parse(a);
      let y = JSON.parse(b);
      if (normalize) {
        const sort = (v: any): any =>
          Array.isArray(v)
            ? v.map(sort)
            : v && typeof v === 'object'
              ? Object.keys(v)
                  .sort()
                  .reduce((o, k) => ((o[k] = sort(v[k])), o), {} as any)
              : v;
        x = sort(x);
        y = sort(y);
      }
      return diffJson(JSON.stringify(x), JSON.stringify(y));
    } catch {
      return null;
    }
  }, [a, b, normalize, mode]);

  return (
    <div className="panel" style={{ padding: 16 }}>
      <div className="toolbar">
        <div className="toolbar-group">
          <label>Comparison
            <select className="field-input" value={mode} onChange={(event) => setMode(event.target.value as typeof mode)}>
              <option value="json">JSON</option><option value="text">Text</option>
            </select>
          </label>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setA(mode === 'json' ? '{\n  "name": "Parser",\n  "version": 1\n}' : 'First version of a text document.');
              setB(mode === 'json' ? '{\n  "name": "DevTools",\n  "version": 2\n}' : 'Updated version of a text document.');
            }}
          >
            Load Sample
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setA('');
              setB('');
            }}
          >
            Clear
          </button>
        </div>

        {mode === 'json' && <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--muted)' }}>
          <input
            type="checkbox"
            checked={normalize}
            onChange={(e) => {
              setNormalize(e.target.checked);
              track('tool_used', { tool: 'json_diff' });
            }}
          />
          Normalize key order
        </label>}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 12 }}>
        <textarea className="editor code" aria-label="First comparison input" value={a} onChange={(e) => setA(e.target.value)} spellCheck={false} style={{ minHeight: 240 }} />
        <textarea className="editor code" aria-label="Second comparison input" value={b} onChange={(e) => setB(e.target.value)} spellCheck={false} style={{ minHeight: 240 }} />
      </div>

      <div className="output-box" style={{ marginTop: 12, overflow: 'auto' }}>
        {parts ? (
          <pre className="code" style={{ margin: 0 }}>
            {parts.map((p, i) => (
              <span
                key={i}
                style={{
                  color: p.added ? 'var(--ok)' : p.removed ? 'var(--err)' : 'inherit',
                  background: p.added ? 'var(--ok-bg)' : p.removed ? 'var(--err-bg)' : 'transparent',
                }}
              >
                {p.value}
              </span>
            ))}
          </pre>
        ) : (
          <p style={{ color: 'var(--err)', margin: 0, fontSize: 13 }}>Both inputs must contain valid JSON.</p>
        )}
      </div>
    </div>
  );
}
