import { useMemo, useState } from 'react';
import CopyButton from './CopyButton';

type ResultTab = 'a-only' | 'b-only' | 'common' | 'union';

const tabs: { id: ResultTab; label: string }[] = [
  { id: 'a-only', label: 'In A Only' },
  { id: 'b-only', label: 'In B Only' },
  { id: 'common', label: 'Common in Both' },
  { id: 'union', label: 'All Unique' },
];

function uniqueLines(source: string, trimWhitespace: boolean, caseInsensitive: boolean) {
  const values = source.split(/\r\n|\r|\n/).filter((value) => value.trim().length > 0);
  const result = new Map<string, string>();
  for (const rawValue of values) {
    const value = trimWhitespace ? rawValue.trim() : rawValue;
    const key = caseInsensitive ? value.toLocaleLowerCase() : value;
    if (!result.has(key)) result.set(key, value);
  }
  return result;
}

export default function ListCompareDeduplicate() {
  const [listA, setListA] = useState('alpha\nbeta\ngamma\nalpha');
  const [listB, setListB] = useState('BETA\ngamma\ndelta');
  const [caseInsensitive, setCaseInsensitive] = useState(true);
  const [trimWhitespace, setTrimWhitespace] = useState(true);
  const [activeTab, setActiveTab] = useState<ResultTab>('a-only');

  const result = useMemo(() => {
    const a = uniqueLines(listA, trimWhitespace, caseInsensitive);
    const b = uniqueLines(listB, trimWhitespace, caseInsensitive);
    const aOnly = [...a].filter(([key]) => !b.has(key)).map(([, value]) => value);
    const bOnly = [...b].filter(([key]) => !a.has(key)).map(([, value]) => value);
    const common = [...a].filter(([key]) => b.has(key)).map(([, value]) => value);
    const union = [...a.values(), ...bOnly];
    return {
      'a-only': aOnly,
      'b-only': bOnly,
      common,
      union,
    };
  }, [listA, listB, caseInsensitive, trimWhitespace]);
  const activeItems = result[activeTab];

  return (
    <div className="panel tool-workspace" style={{ display: 'grid', gap: 14 }}>
      <div className="tool-options">
        <label><input type="checkbox" checked={caseInsensitive} onChange={(event) => setCaseInsensitive(event.target.checked)} /> Case-insensitive matching</label>
        <label><input type="checkbox" checked={trimWhitespace} onChange={(event) => setTrimWhitespace(event.target.checked)} /> Trim whitespace</label>
      </div>
      <div className="tool-panels">
        <label className="tool-field">List A
          <textarea className="editor code" rows={10} value={listA} onChange={(event) => setListA(event.target.value)} aria-label="List A" spellCheck={false} />
        </label>
        <label className="tool-field">List B
          <textarea className="editor code" rows={10} value={listB} onChange={(event) => setListB(event.target.value)} aria-label="List B" spellCheck={false} />
        </label>
      </div>
      <div className="result-tabs" role="tablist" aria-label="List comparison results">
        {tabs.map((tab) => (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`result-tab ${activeTab === tab.id ? 'result-tab-active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
            key={tab.id}
          >
            {tab.label}<span className="result-count">{result[tab.id].length}</span>
          </button>
        ))}
      </div>
      <section role="tabpanel" className="result-panel" aria-label={tabs.find((tab) => tab.id === activeTab)?.label}>
        <textarea className="editor code" rows={9} value={activeItems.join('\n')} readOnly aria-label="List comparison output" spellCheck={false} />
        <div className="toolbar">
          <span className="badge">{activeItems.length} unique values</span>
          <CopyButton text={activeItems.join('\n')} />
        </div>
      </section>
    </div>
  );
}
