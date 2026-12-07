import { useState } from 'react';
import { format } from 'sql-formatter';

const dialects = [
  ['sql', 'Standard SQL'],
  ['postgresql', 'PostgreSQL'],
  ['mysql', 'MySQL'],
  ['sqlite', 'SQLite'],
] as const;

export default function SqlFormatterTool() {
  const [source, setSource] = useState('select id,name from users where active=true order by name;');
  const [output, setOutput] = useState('');
  const [dialect, setDialect] = useState<(typeof dialects)[number][0]>('sql');
  const [uppercase, setUppercase] = useState(true);
  const [error, setError] = useState('');

  const run = () => {
    try {
      setOutput(format(source, { language: dialect, keywordCase: uppercase ? 'upper' : 'preserve' }));
      setError('');
    } catch (reason) {
      setOutput('');
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  };

  return (
    <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
      <label>SQL dialect
        <select className="field-input" value={dialect} onChange={(event) => setDialect(event.target.value as typeof dialect)}>
          {dialects.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select>
      </label>
      <label><input type="checkbox" checked={uppercase} onChange={(event) => setUppercase(event.target.checked)} /> Uppercase keywords</label>
      <textarea className="field-input code" aria-label="SQL input" rows={10} value={source} onChange={(event) => setSource(event.target.value)} />
      <button className="btn" type="button" onClick={run}>Format SQL</button>
      {error && <p role="alert" style={{ color: 'var(--err)' }}>{error}</p>}
      <textarea className="field-input code" aria-label="SQL output" rows={10} readOnly value={output} />
    </div>
  );
}
