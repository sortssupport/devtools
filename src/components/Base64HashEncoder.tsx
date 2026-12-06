import { useState } from 'react';
import CopyButton from './CopyButton';
import { track } from './analytics';

export default function Base64HashEncoder() {
  const [input, setInput] = useState('DevTools');
  const [output, setOutput] = useState('');
  const [count, setCount] = useState(5);

  const b64 = (encode: boolean, url = false) => {
    try {
      if (encode) {
        const bytes = new TextEncoder().encode(input);
        let s = btoa(String.fromCharCode(...bytes));
        if (url) s = s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        setOutput(s);
      } else {
        const s = url ? input.replace(/-/g, '+').replace(/_/g, '/') : input;
        setOutput(
          decodeURIComponent(
            Array.from(atob(s))
              .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
              .join('')
          )
        );
      }
      track('tool_used', { tool: 'base64_hash' });
    } catch {
      setOutput('Invalid input');
    }
  };

  const hash = async (algo: 'SHA-256' | 'SHA-512') => {
    const data = new TextEncoder().encode(input);
    const bytes = await crypto.subtle.digest(algo, data);
    setOutput([...new Uint8Array(bytes)].map((x) => x.toString(16).padStart(2, '0')).join(''));
    track('tool_used', { tool: 'base64_hash', action: algo });
  };

  const uuid = () => {
    setOutput(Array.from({ length: count }, () => crypto.randomUUID()).join('\n'));
    track('tool_used', { tool: 'base64_hash', action: 'uuid' });
  };

  const url = (encode: boolean) => {
    setOutput(encode ? encodeURIComponent(input) : decodeURIComponent(input));
    track('tool_used', { tool: 'base64_hash', action: 'url' });
  };

  return (
    <div className="panel" style={{ padding: 16 }}>
      <div className="toolbar">
        <div className="toolbar-group">
          <button type="button" className="btn" onClick={() => setInput('DevTools')}>
            Load Sample
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setInput('');
              setOutput('');
            }}
          >
            Clear
          </button>
        </div>
      </div>

      <textarea className="editor" value={input} onChange={(e) => setInput(e.target.value)} style={{ minHeight: 120 }} />

      <div className="toolbar-group" style={{ margin: '12px 0' }}>
        <button type="button" className="btn" onClick={() => b64(true)}>Base64 Encode</button>
        <button type="button" className="btn" onClick={() => b64(false)}>Base64 Decode</button>
        <button type="button" className="btn" onClick={() => b64(true, true)}>Base64URL Encode</button>
        <button type="button" className="btn" onClick={() => b64(false, true)}>Base64URL Decode</button>
        <button type="button" className="btn" onClick={() => url(true)}>URL Encode</button>
        <button type="button" className="btn" onClick={() => url(false)}>URL Decode</button>
        <button type="button" className="btn" onClick={() => hash('SHA-256')}>SHA-256</button>
        <button type="button" className="btn" onClick={() => hash('SHA-512')}>SHA-512</button>
        <input
          type="number"
          min="1"
          max="100"
          value={count}
          onChange={(e) => setCount(Number(e.target.value))}
          className="field-input code"
          style={{ width: 64 }}
        />
        <button type="button" className="btn" onClick={uuid}>UUID v4</button>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <h3 style={{ fontSize: 13, fontWeight: 600, margin: 0 }}>Output</h3>
        <CopyButton text={output} onCopy={() => track('copy_output', { tool: 'base64_hash' })} />
      </div>
      <textarea readOnly value={output} className="output-box code" style={{ minHeight: 150 }} />
    </div>
  );
}
