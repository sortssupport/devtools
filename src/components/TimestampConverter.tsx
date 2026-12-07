import { useEffect, useMemo, useState } from 'react';
import CopyButton from './CopyButton';

type TimestampUnit = 'auto' | 'seconds' | 'milliseconds';
type TimestampMode = 'single' | 'batch';

function timestampDate(value: string, unit: TimestampUnit) {
  if (!value.trim() || !Number.isFinite(Number(value))) return null;
  const numeric = Number(value);
  const milliseconds = unit === 'seconds' ? numeric * 1000 : unit === 'milliseconds' ? numeric : Math.abs(numeric) < 100_000_000_000 ? numeric * 1000 : numeric;
  const date = new Date(milliseconds);
  return Number.isNaN(date.getTime()) ? null : date;
}

function dateLabels(date: Date) {
  return [
    ['UTC', date.toUTCString()],
    ['Local time', date.toString()],
    ['ISO 8601', date.toISOString()],
    ['IST', new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      hour: '2-digit',
      hour12: false,
      minute: '2-digit',
      month: 'short',
      second: '2-digit',
      year: 'numeric',
      timeZoneName: 'short',
    }).format(date)],
  ] as const;
}

function batchTimestampLines(source: string) {
  const matches = source.match(/\b-?\d{10}(?:\d{3})?\b/g) ?? [];
  return matches.map((value) => {
    const date = timestampDate(value, 'auto');
    return date
      ? `${value}\t${date.toISOString()}\t${date.toUTCString()}\t${date.toString()}\t${dateLabels(date)[3][1]}`
      : `${value}\tInvalid timestamp`;
  });
}

export default function TimestampConverter() {
  const [mounted, setMounted] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  const [mode, setMode] = useState<TimestampMode>('single');
  const [timestamp, setTimestamp] = useState('1710000000000');
  const [unit, setUnit] = useState<TimestampUnit>('auto');
  const [humanDate, setHumanDate] = useState('2024-03-09T12:00');
  const [batchInput, setBatchInput] = useState('Request started at 1710000000\nRequest ended at 1710003600000');

  useEffect(() => {
    setMounted(true);
    setNow(Date.now());
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const convertedDate = useMemo(() => timestampDate(timestamp, unit), [timestamp, unit]);
  const dateTimestamp = useMemo(() => {
    if (!mounted) return null;
    if (!humanDate) return null;
    const date = new Date(humanDate);
    return Number.isNaN(date.getTime()) ? null : date;
  }, [humanDate, mounted]);
  const batchOutput = useMemo(() => mounted ? batchTimestampLines(batchInput).join('\n') : '', [batchInput, mounted]);
  const currentSeconds = now === null ? '' : String(Math.floor(now / 1000));
  const currentMilliseconds = now === null ? '' : String(now);

  return (
    <div className="panel tool-workspace" style={{ display: 'grid', gap: 16 }}>
      <section className="timestamp-now">
        <div>
          <div className="muted" style={{ fontSize: 12 }}>Current Unix timestamp</div>
          <strong className="code timestamp-now-value">{currentSeconds || 'Loading...'}</strong>
          <span className="muted"> seconds</span>
        </div>
        <div className="timestamp-now-actions">
          <CopyButton text={String(currentSeconds)} label="Copy seconds" />
          <CopyButton text={currentMilliseconds} label="Copy milliseconds" />
        </div>
      </section>

      <div className="result-tabs" role="tablist" aria-label="Timestamp conversion mode">
        <button type="button" role="tab" aria-selected={mode === 'single'} className={`result-tab ${mode === 'single' ? 'result-tab-active' : ''}`} onClick={() => setMode('single')}>Single timestamp</button>
        <button type="button" role="tab" aria-selected={mode === 'batch'} className={`result-tab ${mode === 'batch' ? 'result-tab-active' : ''}`} onClick={() => setMode('batch')}>Batch converter</button>
      </div>

      {mode === 'single' ? (
        <div className="timestamp-workspace">
          <section className="timestamp-section">
            <h2>Unix timestamp to date</h2>
            <label className="tool-field">Timestamp
              <input className="field-input" inputMode="decimal" value={timestamp} onChange={(event) => setTimestamp(event.target.value)} aria-label="Unix timestamp" />
            </label>
            <label className="tool-field">Input unit
              <select className="field-input" value={unit} onChange={(event) => setUnit(event.target.value as TimestampUnit)}>
                <option value="auto">Auto-detect</option><option value="seconds">Seconds</option><option value="milliseconds">Milliseconds</option>
              </select>
            </label>
            {mounted && convertedDate ? (
              <dl className="timestamp-values">
                {dateLabels(convertedDate).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
              </dl>
            ) : <p className={mounted ? 'field-error' : 'muted'} role={mounted ? 'alert' : undefined}>{mounted ? 'Enter a valid Unix timestamp.' : 'Preparing timezone output...'}</p>}
          </section>
          <section className="timestamp-section">
            <h2>Date to Unix timestamp</h2>
            <label className="tool-field">Local date and time
              <input className="field-input" type="datetime-local" value={humanDate} onChange={(event) => setHumanDate(event.target.value)} aria-label="Human date and time" />
            </label>
            {dateTimestamp ? (
              <dl className="timestamp-values">
                <div><dt>Seconds</dt><dd className="code">{Math.floor(dateTimestamp.getTime() / 1000)}</dd></div>
                <div><dt>Milliseconds</dt><dd className="code">{dateTimestamp.getTime()}</dd></div>
                <div><dt>ISO 8601</dt><dd>{dateTimestamp.toISOString()}</dd></div>
              </dl>
            ) : <p className={mounted ? 'field-error' : 'muted'} role={mounted ? 'alert' : undefined}>{mounted ? 'Choose a valid date and time.' : 'Preparing date conversion...'}</p>}
          </section>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>Paste log text containing 10-digit seconds or 13-digit milliseconds. Matching timestamps are converted locally.</p>
          <label className="tool-field">Log lines or timestamps
            <textarea className="editor code" rows={8} value={batchInput} onChange={(event) => setBatchInput(event.target.value)} aria-label="Batch timestamp input" spellCheck={false} />
          </label>
          <div className="toolbar">
            <span className="badge">{batchOutput ? batchOutput.split('\n').length : 0} timestamps</span>
            <CopyButton text={batchOutput} />
          </div>
          <label className="tool-field">Converted timestamps
            <textarea className="editor code" rows={8} value={`Timestamp\tISO 8601\tUTC\tLocal time\tIST\n${batchOutput}`} readOnly aria-label="Batch timestamp output" spellCheck={false} />
          </label>
        </div>
      )}
    </div>
  );
}
