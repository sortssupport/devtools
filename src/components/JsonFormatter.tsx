import { useMemo, useState } from 'react';
import { Download, Braces } from 'lucide-react';
import CopyButton from './CopyButton';
import { track } from './analytics';

const sample = { name: 'ParserDevTools', local: true, tools: ['JSON', 'JWT', 'Regex'], nested: { count: 7 } };

export default function JsonFormatter() {
  const [input, setInput] = useState(JSON.stringify(sample, null, 2));
  const [indent, setIndent] = useState(2);

  const parsed = useMemo(() => {
    try {
      return { value: JSON.stringify(JSON.parse(input), null, indent), error: '' };
    } catch (e: any) {
      const match = e.message.match(/position (\d+)/);
      return { value: '', error: e.message + (match ? ` · Character ${match[1]}` : '') };
    }
  }, [input, indent]);

  const download = () => {
    const blob = new Blob([parsed.value], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'formatted.json';
    a.click();
    URL.revokeObjectURL(a.href);
    track('download_file', { tool: 'json_formatter' });
  };

  const min = () => {
    try {
      setInput(JSON.stringify(JSON.parse(input)));
      track('tool_used', { tool: 'json_formatter', action: 'minify' });
    } catch {}
  };

  return (
    <div className="panel" style={{ padding: 16 }}>
      <div className="toolbar">
        <div className="toolbar-group">
          <button
            type="button"
            className="btn"
            onClick={() => {
              setInput(JSON.stringify(sample, null, indent));
              track('tool_used', { tool: 'json_formatter', action: 'sample' });
            }}
          >
            <Braces size={14} />
            <span>Load Sample</span>
          </button>
          <button type="button" className="btn" onClick={() => setInput('')}>
            Clear
          </button>
        </div>

        <div className="toolbar-group">
          {[2, 4].map((n) => (
            <button
              key={n}
              type="button"
              className={`btn ${indent === n ? 'btn-active' : ''}`}
              onClick={() => setIndent(n)}
            >
              {n} Spaces
            </button>
          ))}
          <button type="button" className="btn" onClick={min}>
            Minify
          </button>
        </div>

        <div className="toolbar-group">
          <CopyButton text={parsed.value} onCopy={() => track('copy_output', { tool: 'json_formatter' })} />
          <button type="button" className="btn" onClick={download} disabled={!parsed.value}>
            <Download size={14} />
            <span>Download</span>
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 12 }}>
        <textarea
          className="editor code"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          spellCheck={false}
          aria-label="JSON input"
          style={{ minHeight: 420, resize: 'vertical' }}
        />
        <div className="output-box" style={{ minHeight: 420, overflow: 'auto' }}>
          {parsed.error ? (
            <p style={{ color: 'var(--err)', margin: 0, fontSize: 13 }}>{parsed.error}</p>
          ) : (
            <pre className="code" style={{ margin: 0 }}>
              {parsed.value}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
