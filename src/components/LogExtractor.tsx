import { useMemo, useState } from 'react';
import CopyButton from './CopyButton';

type ExtractMode = 'ipv4' | 'ipv6' | 'email' | 'uuid' | 'url' | 'contains' | 'excludes';

const modes: { value: ExtractMode; label: string }[] = [
  { value: 'ipv4', label: 'IPv4 addresses' },
  { value: 'ipv6', label: 'IPv6 addresses' },
  { value: 'email', label: 'Email addresses' },
  { value: 'uuid', label: 'UUIDs' },
  { value: 'url', label: 'URLs' },
  { value: 'contains', label: 'Lines matching keyword' },
  { value: 'excludes', label: 'Lines excluding keyword' },
];

function isValidIpv4(value: string) {
  const parts = value.split('.');
  return parts.length === 4 && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255);
}

function isValidIpv6(value: string) {
  if (!value.includes(':')) return false;
  try {
    new URL(`http://[${value}]/`);
    return true;
  } catch {
    return false;
  }
}

function extractUnique(source: string, mode: ExtractMode, keyword: string, caseInsensitive: boolean) {
  if (mode === 'contains' || mode === 'excludes') {
    if (!keyword) return [];
    const needle = caseInsensitive ? keyword.toLocaleLowerCase() : keyword;
    return source.split(/\r\n|\r|\n/).filter((line) => {
      const haystack = caseInsensitive ? line.toLocaleLowerCase() : line;
      const matches = haystack.includes(needle);
      return mode === 'contains' ? matches : !matches;
    });
  }

  let matches: string[] = [];
  if (mode === 'ipv4') {
    matches = source.match(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g) ?? [];
    matches = matches.filter(isValidIpv4);
  } else if (mode === 'ipv6') {
    matches = source.match(/[0-9a-fA-F:]{2,45}(?:\.\d{1,3}){0,4}/g) ?? [];
    matches = matches.filter(isValidIpv6);
  } else if (mode === 'email') {
    matches = source.match(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi) ?? [];
  } else if (mode === 'uuid') {
    matches = source.match(/\b[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\b/gi) ?? [];
  } else {
    matches = source.match(/\bhttps?:\/\/[^\s<>"']+/gi) ?? [];
    matches = matches.map((value) => value.replace(/[),.;!?]+$/, ''));
  }

  const seen = new Set<string>();
  return matches.filter((value) => {
    const key = value.toLocaleLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export default function LogExtractor() {
  const [source, setSource] = useState('2024-01-15 ERROR 192.168.1.20 user=demo-user@sample.invalid request=550e8400-e29b-41d4-a716-446655440000 https://example.com/api');
  const [mode, setMode] = useState<ExtractMode>('ipv4');
  const [keyword, setKeyword] = useState('ERROR');
  const [caseInsensitive, setCaseInsensitive] = useState(true);
  const results = useMemo(() => extractUnique(source, mode, keyword, caseInsensitive), [source, mode, keyword, caseInsensitive]);
  const lineMode = mode === 'contains' || mode === 'excludes';

  return (
    <div className="panel tool-workspace" style={{ display: 'grid', gap: 14 }}>
      <div className="tool-settings-grid log-controls">
        <label className="tool-field">Extraction mode
          <select className="field-input" value={mode} onChange={(event) => setMode(event.target.value as ExtractMode)}>
            {modes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        {lineMode && <label className="tool-field">Keyword
          <input className="field-input" value={keyword} onChange={(event) => setKeyword(event.target.value)} aria-label="Keyword to match" />
        </label>}
      </div>
      {lineMode && <div className="tool-options"><label><input type="checkbox" checked={caseInsensitive} onChange={(event) => setCaseInsensitive(event.target.checked)} /> Case-insensitive matching</label></div>}
      <div className="tool-panels">
        <label className="tool-field">Log input
          <textarea className="editor code" rows={12} value={source} onChange={(event) => setSource(event.target.value)} aria-label="Log lines input" spellCheck={false} />
        </label>
        <div className="tool-field">
          <div className="tool-label-row"><span>Extracted {modes.find((item) => item.value === mode)?.label}</span><span className="badge">{results.length} {lineMode ? 'lines' : 'unique values'}</span></div>
          <textarea className="editor code" rows={12} value={results.join('\n')} readOnly aria-label="Extracted log values" spellCheck={false} />
          <div className="toolbar"><CopyButton text={results.join('\n')} /></div>
        </div>
      </div>
      <p className="muted" style={{ margin: 0, fontSize: 12 }}>All matching happens locally in this tab. The log text is never uploaded.</p>
    </div>
  );
}
