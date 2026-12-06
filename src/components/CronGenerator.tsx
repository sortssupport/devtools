import { useMemo, useState } from 'react';
import cronstrue from 'cronstrue';
import { CronExpressionParser } from 'cron-parser';
import { track } from './analytics';

export default function CronGenerator() {
  const [minute, setMinute] = useState('*');
  const [hour, setHour] = useState('*');
  const [day, setDay] = useState('*');
  const [month, setMonth] = useState('*');
  const [week, setWeek] = useState('*');

  const result = useMemo(() => {
    const expr = [minute, hour, day, month, week].join(' ');
    try {
      const text = cronstrue.toString(expr, { use24HourTimeFormat: true });
      const interval = CronExpressionParser.parse(expr);
      const runs = [];
      for (let i = 0; i < 10; i++) runs.push(interval.next().toDate());
      return { expr, text, runs, error: '' };
    } catch (e: any) {
      return { expr, text: '', runs: [], error: e.message || 'Invalid cron expression' };
    }
  }, [minute, hour, day, month, week]);

  const selects = (label: string, value: string, set: (v: string) => void, opts: string[]) => (
    <label style={{ display: 'grid', gap: 6, fontSize: 12.5, fontWeight: 500, color: 'var(--muted)' }}>
      <span>{label}</span>
      <select
        value={value}
        onChange={(e) => {
          set(e.target.value);
          track('tool_used', { tool: 'cron_generator' });
        }}
        className="field-input code"
        style={{ height: 36 }}
      >
        {opts.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="panel" style={{ padding: 16 }}>
      <div className="toolbar">
        <div className="toolbar-group">
          <button
            type="button"
            className="btn"
            onClick={() => {
              setMinute('*/5');
              setHour('*');
              setDay('*');
              setMonth('*');
              setWeek('*');
            }}
          >
            Load Sample
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setMinute('*');
              setHour('*');
              setDay('*');
              setMonth('*');
              setWeek('*');
            }}
          >
            Reset
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(110px,1fr))', gap: 10 }}>
        {selects('Minute', minute, setMinute, ['*', '*/5', '*/15', '0', '15', '30', '45'])}
        {selects('Hour', hour, setHour, ['*', '*/2', '0', '6', '12', '18'])}
        {selects('Day', day, setDay, ['*', '1', '15', 'L'])}
        {selects('Month', month, setMonth, ['*', '1', '6', '12'])}
        {selects('Weekday', week, setWeek, ['*', '0', '1', '5', 'MON-FRI'])}
      </div>

      <div className="output-box" style={{ marginTop: 14 }}>
        <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>Expression</div>
        <div className="code" style={{ fontSize: 18, fontWeight: 600 }}>{result.expr}</div>
        <p style={{ margin: '6px 0 0', fontSize: 13.5, color: 'var(--muted)' }}>{result.text}</p>
        {result.error && <p style={{ color: 'var(--err)', margin: '6px 0 0', fontSize: 13 }}>{result.error}</p>}
      </div>

      {result.runs.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 12, marginTop: 14 }}>
          <section className="output-box">
            <h3 style={{ fontSize: 12.5, fontWeight: 600, margin: '0 0 8px', color: 'var(--muted)' }}>Next runs (Local)</h3>
            {result.runs.map((d, i) => (
              <div className="code" style={{ fontSize: 12.5, lineHeight: 1.7 }} key={i}>{d.toLocaleString()}</div>
            ))}
          </section>
          <section className="output-box">
            <h3 style={{ fontSize: 12.5, fontWeight: 600, margin: '0 0 8px', color: 'var(--muted)' }}>Next runs (UTC)</h3>
            {result.runs.map((d, i) => (
              <div className="code" style={{ fontSize: 12.5, lineHeight: 1.7 }} key={i}>{d.toUTCString()}</div>
            ))}
          </section>
        </div>
      )}
    </div>
  );
}
