import { useState } from 'react';
import Papa from 'papaparse';

type JsonRecord = Record<string, unknown>;

function flatten(value: JsonRecord, prefix = '', result: JsonRecord = {}) {
  for (const [key, entry] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      flatten(entry as JsonRecord, path, result);
    } else {
      result[path] = Array.isArray(entry) ? JSON.stringify(entry) : entry;
    }
  }
  return result;
}

function download(content: string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function JsonCsvConverter() {
  const [source, setSource] = useState('[{"name":"Ada","team":"Platform"},{"name":"Lin","team":"Data"}]');
  const [output, setOutput] = useState('');
  const [delimiter, setDelimiter] = useState(',');
  const [direction, setDirection] = useState<'json-to-csv' | 'csv-to-json'>('json-to-csv');
  const [error, setError] = useState('');

  const convert = () => {
    try {
      if (direction === 'json-to-csv') {
        const parsed: unknown = JSON.parse(source);
        if (!Array.isArray(parsed) || parsed.some((row) => !row || typeof row !== 'object' || Array.isArray(row))) {
          throw new Error('Provide a JSON array of objects to create CSV rows.');
        }
        const rows = (parsed as JsonRecord[]).map((row) => flatten(row));
        setOutput(Papa.unparse(rows, { delimiter, newline: '\r\n' }));
      } else {
        const parsed = Papa.parse<Record<string, string>>(source, { header: true, delimiter, skipEmptyLines: true });
        if (parsed.errors.length) throw new Error(parsed.errors.map((item) => `Row ${typeof item.row === 'number' ? item.row + 1 : 'unknown'}: ${item.message}`).join('\n'));
        setOutput(JSON.stringify(parsed.data, null, 2));
      }
      setError('');
    } catch (reason) {
      setOutput('');
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  };

  return (
    <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <label>Direction
          <select className="field-input" value={direction} onChange={(event) => setDirection(event.target.value as typeof direction)}>
            <option value="json-to-csv">JSON to CSV</option><option value="csv-to-json">CSV to JSON</option>
          </select>
        </label>
        <label>Delimiter
          <select className="field-input" value={delimiter} onChange={(event) => setDelimiter(event.target.value)}>
            <option value=",">Comma (,)</option><option value=";">Semicolon (;)</option><option value={'\t'}>Tab</option>
          </select>
        </label>
      </div>
      <textarea className="field-input code" aria-label="JSON or CSV input" rows={10} value={source} onChange={(event) => setSource(event.target.value)} />
      <button className="btn" type="button" onClick={convert}>Convert locally</button>
      {error && <pre role="alert" style={{ color: 'var(--err)', whiteSpace: 'pre-wrap' }}>{error}</pre>}
      <textarea className="field-input code" aria-label="Converted output" rows={10} readOnly value={output} />
      {output && <div className="toolbar">
        <button className="btn" type="button" onClick={() => download(output, direction === 'json-to-csv' ? 'data.csv' : 'data.json', direction === 'json-to-csv' ? 'text/csv' : 'application/json')}>
          Download {direction === 'json-to-csv' ? 'CSV' : 'JSON'}
        </button>
      </div>}
    </div>
  );
}
