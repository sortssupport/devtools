import { useMemo, useState } from 'react';
import { track } from './analytics';

export default function RegexTester() {
  const [pattern, setPattern] = useState('[\\w.-]+@[\\w.-]+\\.[A-Za-z]{2,}');
  const [text, setText] = useState('Contact ada@parserdevtools.com or help@parserdevtools.com');
  const [flags, setFlags] = useState('gi');
  const presets = [
    ['Email', '[\\w.-]+@[\\w.-]+\\.[A-Za-z]{2,}', 'gi'],
    ['Indian PAN', '[A-Z]{5}[0-9]{4}[A-Z]', 'gi'],
    ['Aadhaar', '\\b[2-9]{1}[0-9]{11}\\b', 'g'],
    ['URL', 'https?:\\/\\/[\\w.-]+(?:\\/[\\w.-]*)*', 'gi'],
    ['ISO Date', '\\b\\d{4}-\\d{2}-\\d{2}\\b', 'g'],
  ] as const;

  const result = useMemo(() => {
    try {
      const re = new RegExp(pattern, flags);
      const matchRegex = new RegExp(pattern, flags.includes('g') ? flags : flags + 'g');
      const matches = [...text.matchAll(matchRegex)].map((m) => ({ match: m[0], index: m.index || 0, groups: m.slice(1) }));
      const highlighted = text.replace(re, (m) => `<mark style="background:var(--accent-soft);color:var(--accent);border-radius:3px;padding:0 2px">${m}</mark>`);
      return { matches, error: '', highlighted };
    } catch (e: any) {
      return { matches: [], error: e.message, highlighted: text };
    }
  }, [pattern, text, flags]);

  return (
    <div className="panel" style={{ padding: 16 }}>
      <div className="toolbar">
        <div className="toolbar-group">
          <button
            type="button"
            className="btn"
            onClick={() => {
              setPattern('[\\w.-]+@[\\w.-]+\\.[A-Za-z]{2,}');
              setText('Contact ada@parserdevtools.com or help@parserdevtools.com');
              setFlags('gi');
            }}
          >
            Load Sample
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setPattern('');
              setText('');
            }}
          >
            Clear
          </button>
        </div>

        <div className="toolbar-group">
          {presets.map(([name, presetPattern, presetFlags]) => (
            <button
              key={name}
              type="button"
              className={`btn ${pattern === presetPattern ? 'btn-active' : ''}`}
              onClick={() => {
                setPattern(presetPattern);
                setFlags(presetFlags);
                track('tool_used', { tool: 'regex_tester', action: name });
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10, flexWrap: 'wrap' }}>
        <input
          className="editor code"
          value={pattern}
          onChange={(e) => setPattern(e.target.value)}
          placeholder="Regular expression…"
          style={{ flex: '1 1 260px', height: 36, padding: '0 12px' }}
        />
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 13 }}>
          {['g', 'i', 'm', 's'].map((flag) => (
            <label key={flag} className="code" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--muted)' }}>
              <input
                type="checkbox"
                checked={flags.includes(flag)}
                onChange={(e) => setFlags(e.target.checked ? flags + flag : [...flags].filter((x) => x !== flag).join(''))}
              />
              {flag}
            </label>
          ))}
        </div>
      </div>

      <textarea className="editor" value={text} onChange={(e) => setText(e.target.value)} style={{ minHeight: 160 }} />

      {result.error ? (
        <p style={{ color: 'var(--err)', margin: '12px 0 0', fontSize: 13 }}>{result.error}</p>
      ) : (
        <div style={{ marginTop: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <h3 style={{ fontSize: 13, fontWeight: 600, margin: 0 }}>Matches</h3>
            <span className="badge">{result.matches.length}</span>
          </div>
          <div
            className="output-box"
            style={{ marginBottom: 10 }}
            dangerouslySetInnerHTML={{
              __html: result.highlighted
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/&lt;mark style="([^"]*)"&gt;/g, '<mark style="$1">')
                .replace(/&lt;\/mark&gt;/g, '</mark>'),
            }}
          />
          <pre className="output-box code" style={{ margin: 0 }}>{JSON.stringify(result.matches, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}
