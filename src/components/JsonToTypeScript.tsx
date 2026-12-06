import { useMemo, useState } from 'react';
import CopyButton from './CopyButton';
import { track } from './analytics';

function infer(value: any, name = 'Root'): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return value.length ? `${infer(value[0], 'Item')}[]` : 'unknown[]';
  if (typeof value === 'object') {
    const fields = Object.entries(value)
      .map(([key, val]) => {
        const safeKey = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? key : `"${key}"`;
        return `  ${safeKey}: ${infer(val, key[0]?.toUpperCase() + key.slice(1))};`;
      })
      .join('\n');
    return `interface ${name} {\n${fields}\n}`;
  }
  return typeof value === 'number' ? 'number' : typeof value === 'boolean' ? 'boolean' : 'string';
}

export default function JsonToTypeScript() {
  const sample = '{"id":1,"name":"Ada","roles":["admin"],"active":true}';
  const [input, setInput] = useState(sample);
  const [table, setTable] = useState('users');

  const out = useMemo(() => {
    try {
      const v = JSON.parse(input);
      const ts = infer(v, 'Root');
      const obj = Array.isArray(v) ? v[0] : v;
      const sql =
        obj && typeof obj === 'object'
          ? `CREATE TABLE ${table.replace(/[^a-zA-Z0-9_]/g, '_')} (\n${Object.entries(obj)
              .map(
                ([k, val]) =>
                  `  ${k.replace(/[^a-zA-Z0-9_]/g, '_')} ${
                    typeof val === 'number'
                      ? 'INTEGER'
                      : typeof val === 'boolean'
                        ? 'BOOLEAN'
                        : Array.isArray(val) || typeof val === 'object'
                          ? 'TEXT'
                          : 'VARCHAR(255)'
                  }`
              )
              .join(',\n')}\n);`
          : 'SELECT * FROM ' + table + ';';
      return { ts, sql, error: '' };
    } catch (e: any) {
      return { ts: '', sql: '', error: e.message };
    }
  }, [input, table]);

  return (
    <div className="panel" style={{ padding: 16 }}>
      <div className="toolbar">
        <div className="toolbar-group">
          <button type="button" className="btn" onClick={() => setInput(sample)}>
            Load Sample
          </button>
          <button type="button" className="btn" onClick={() => setInput('')}>
            Clear
          </button>
        </div>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--muted)' }}>
          <span>Table name</span>
          <input value={table} onChange={(e) => setTable(e.target.value)} className="field-input code" style={{ width: 150 }} />
        </label>
      </div>

      <textarea className="editor code" value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} style={{ minHeight: 160 }} />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 12, marginTop: 14 }}>
        {out.error ? (
          <p style={{ color: 'var(--err)', margin: 0, fontSize: 13 }}>{out.error}</p>
        ) : (
          <>
            <section>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <h3 style={{ fontSize: 13, fontWeight: 600, margin: 0 }}>TypeScript</h3>
                <CopyButton text={out.ts} onCopy={() => track('copy_output', { tool: 'json_to_typescript' })} />
              </div>
              <pre className="output-box code" style={{ margin: 0 }}>{out.ts}</pre>
            </section>
            <section>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <h3 style={{ fontSize: 13, fontWeight: 600, margin: 0 }}>SQL</h3>
                <CopyButton text={out.sql} onCopy={() => track('copy_output', { tool: 'json_to_typescript' })} />
              </div>
              <pre className="output-box code" style={{ margin: 0 }}>{out.sql}</pre>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
