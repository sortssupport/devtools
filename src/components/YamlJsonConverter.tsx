import { useState } from 'react';
import { dump, load } from 'js-yaml';

export default function YamlJsonConverter() {
  const [source, setSource] = useState('name: DevTools\nactive: true\ntools:\n  - JSON\n  - YAML');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');

  const convert = (direction: 'yaml-to-json' | 'json-to-yaml') => {
    try {
      const value = direction === 'yaml-to-json' ? load(source) : JSON.parse(source);
      const result = direction === 'yaml-to-json'
        ? JSON.stringify(value, null, 2)
        : dump(value, { noRefs: true, lineWidth: -1 });
      setOutput(result);
      setError('');
    } catch (reason) {
      const detail = reason instanceof Error ? reason.message : String(reason);
      setError(detail);
      setOutput('');
    }
  };

  return (
    <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
      <textarea className="field-input code" aria-label="YAML or JSON input" rows={10} value={source} onChange={(event) => setSource(event.target.value)} />
      <div className="toolbar">
        <button className="btn" type="button" onClick={() => convert('yaml-to-json')}>YAML to JSON</button>
        <button className="btn" type="button" onClick={() => convert('json-to-yaml')}>JSON to YAML</button>
      </div>
      {error && <p role="alert" style={{ color: 'var(--err)' }}>{error}</p>}
      <textarea className="field-input code" aria-label="Converted output" rows={10} readOnly value={output} />
    </div>
  );
}
