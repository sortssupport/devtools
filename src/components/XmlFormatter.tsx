import { useState } from 'react';

export default function XmlFormatter() {
  const [source, setSource] = useState('<root><name>DevTools</name><active>true</active></root>');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [indent, setIndent] = useState(2);

  const transform = (minify: boolean) => {
    const document = new DOMParser().parseFromString(source, 'application/xml');
    const parserError = document.querySelector('parsererror');
    if (parserError) {
      setError(parserError.textContent || 'Invalid XML');
      setOutput('');
      return;
    }

    const serialized = new XMLSerializer().serializeToString(document);
    const result = minify
      ? serialized.replace(/>\s+</g, '><').trim()
      : serialized.replace(/(>)(<)(\/*)/g, `$1\n$2$3`).split('\n').reduce((formatted, line) => {
          const trimmed = line.trim();
          if (/^<\//.test(trimmed)) formatted.level = Math.max(0, formatted.level - 1);
          formatted.lines.push(`${' '.repeat(formatted.level * indent)}${trimmed}`);
          if (/^<[^!?/][^>]*[^/]?>$/.test(trimmed) && !/<\/[^>]+>$/.test(trimmed)) formatted.level += 1;
          return formatted;
        }, { level: 0, lines: [] as string[] }).lines.join('\n');

    setError('');
    setOutput(result);
  };

  return (
    <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
      <label>Indentation
        <select className="field-input" value={indent} onChange={(event) => setIndent(Number(event.target.value))}>
          <option value={2}>2 spaces</option><option value={4}>4 spaces</option>
        </select>
      </label>
      <textarea className="field-input code" aria-label="XML input" rows={10} value={source} onChange={(event) => setSource(event.target.value)} />
      <div className="toolbar">
        <button className="btn" type="button" onClick={() => transform(false)}>Format XML</button>
        <button className="btn" type="button" onClick={() => transform(true)}>Minify XML</button>
        <button className="btn" type="button" onClick={() => transform(false)}>Validate XML</button>
      </div>
      {error && <p role="alert" style={{ color: 'var(--err)' }}>{error}</p>}
      <textarea className="field-input code" aria-label="XML output" rows={10} readOnly value={output} />
    </div>
  );
}
