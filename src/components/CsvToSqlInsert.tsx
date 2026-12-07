import { useState } from 'react';
import Papa from 'papaparse';
import CopyButton from './CopyButton';

type SqlDialect = 'postgresql' | 'mysql' | 'sqlserver' | 'sqlite';

function quoteIdentifier(identifier: string, dialect: SqlDialect) {
  if (dialect === 'mysql') return `\`${identifier.replace(/`/g, '``')}\``;
  if (dialect === 'sqlserver') return `[${identifier.replace(/]/g, ']]')}]`;
  return `"${identifier.replace(/"/g, '""')}"`;
}

function quoteQualifiedName(name: string, dialect: SqlDialect) {
  const parts = name.split('.').map((part) => part.trim());
  if (!name.trim() || parts.some((part) => !part)) throw new Error('Enter a table name. Use dots to separate schema and table names.');
  return parts.map((part) => quoteIdentifier(part, dialect)).join('.');
}

function sqlValue(value: string, emptyAsNull: boolean) {
  if (emptyAsNull && value.trim() === '') return 'NULL';
  return `'${value.replace(/'/g, "''")}'`;
}

export default function CsvToSqlInsert() {
  const [source, setSource] = useState('id,name,status\n1,Ada,active\n2,"Lin, Mei",pending');
  const [tableName, setTableName] = useState('users');
  const [dialect, setDialect] = useState<SqlDialect>('postgresql');
  const [firstRowHeaders, setFirstRowHeaders] = useState(true);
  const [emptyAsNull, setEmptyAsNull] = useState(true);
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');

  const generate = () => {
    try {
      const parsed = Papa.parse<string[]>(source, { delimiter: '', skipEmptyLines: 'greedy' });
      if (parsed.errors.length) {
        throw new Error(parsed.errors.map((item) => `Row ${(item.row ?? 0) + 1}: ${item.message}`).join('\n'));
      }
      if (!parsed.data.length) throw new Error('Paste CSV or tab-separated rows to generate an INSERT statement.');

      const rows = parsed.data;
      const headers = firstRowHeaders
        ? rows[0].map((header, index) => header.trim() || `column_${index + 1}`)
        : rows[0].map((_, index) => `column_${index + 1}`);
      const records = firstRowHeaders ? rows.slice(1) : rows;
      if (!records.length) throw new Error('Include at least one data row below the header row.');

      const table = quoteQualifiedName(tableName, dialect);
      const columns = headers.map((header) => quoteIdentifier(header, dialect)).join(', ');
      const values = records.map((row) => {
        const cells = headers.map((_, index) => sqlValue(row[index] ?? '', emptyAsNull));
        return `  (${cells.join(', ')})`;
      });
      setOutput(`INSERT INTO ${table} (${columns})\nVALUES\n${values.join(',\n')};`);
      setError('');
    } catch (reason) {
      setOutput('');
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  };

  return (
    <div className="panel tool-workspace" style={{ display: 'grid', gap: 14 }}>
      <div className="tool-settings-grid">
        <label className="tool-field">Table name
          <input className="field-input" value={tableName} onChange={(event) => setTableName(event.target.value)} aria-label="SQL table name" placeholder="schema.table" />
        </label>
        <label className="tool-field">SQL dialect
          <select className="field-input" value={dialect} onChange={(event) => setDialect(event.target.value as SqlDialect)}>
            <option value="postgresql">PostgreSQL</option><option value="mysql">MySQL</option>
            <option value="sqlserver">SQL Server</option><option value="sqlite">SQLite</option>
          </select>
        </label>
      </div>
      <div className="tool-options">
        <label><input type="checkbox" checked={firstRowHeaders} onChange={(event) => setFirstRowHeaders(event.target.checked)} /> First row contains column names</label>
        <label><input type="checkbox" checked={emptyAsNull} onChange={(event) => setEmptyAsNull(event.target.checked)} /> Empty cells as NULL</label>
      </div>
      <label className="tool-field">CSV or spreadsheet data
        <textarea className="editor code" rows={10} value={source} onChange={(event) => setSource(event.target.value)} aria-label="CSV or spreadsheet input" spellCheck={false} />
      </label>
      <div className="toolbar">
        <button className="btn btn-primary" type="button" onClick={generate}>Generate INSERT</button>
        <span className="muted" style={{ fontSize: 12 }}>Comma-separated or tab-separated input is detected automatically.</span>
      </div>
      {error && <pre role="alert" className="field-error">{error}</pre>}
      <label className="tool-field">SQL output
        <textarea className="editor code" rows={10} value={output} readOnly aria-label="Generated SQL INSERT statement" spellCheck={false} />
      </label>
      <div className="toolbar"><CopyButton text={output} /></div>
    </div>
  );
}
