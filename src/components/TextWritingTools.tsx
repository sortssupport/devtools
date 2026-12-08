import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { diffLines, diffWords } from 'diff';
import type { ToolDefinition } from '../data/toolCatalog';

type Props = { tool: ToolDefinition };

function copyText(value: string) {
  return navigator.clipboard.writeText(value);
}

function downloadText(name: string, value: string) {
  const blob = new Blob([value], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

function TextInput({ value, onChange, label, rows = 8 }: { value: string; onChange: (value: string) => void; label: string; rows?: number }) {
  return <label className="tool-field">{label}<textarea className="editor" rows={rows} value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}

function ActionButton({ value, name = 'text.txt' }: { value: string; name?: string }) {
  return <div className="toolbar-group"><button className="btn" type="button" onClick={() => void copyText(value)}>Copy</button><button className="btn" type="button" onClick={() => downloadText(name, value)}>Download</button></div>;
}

function words(value: string) {
  return value.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) ?? [];
}

function WordCounter() {
  const [text, setText] = useState('');
  const tokens = words(text);
  const frequencies = new Map<string, number>();
  tokens.forEach((word) => frequencies.set(word.toLocaleLowerCase(), (frequencies.get(word.toLocaleLowerCase()) || 0) + 1));
  const top = [...frequencies].sort((a, b) => b[1] - a[1]).slice(0, 10);
  const paragraphs = text.trim() ? text.trim().split(/\n\s*\n/).length : 0;
  const lines = text ? text.split(/\r?\n/).length : 0;
  const longest = tokens.reduce((result, word) => word.length > result.length ? word : result, '');
  const average = tokens.length ? (tokens.reduce((sum, word) => sum + word.length, 0) / tokens.length).toFixed(1) : '0';
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
    <TextInput label="Text" value={text} onChange={setText} rows={10} />
    <div className="case-result-grid">{[['Words', tokens.length], ['Characters', text.length], ['Characters without spaces', text.replace(/\s/g, '').length], ['Sentences', (text.match(/[.!?]+(?=\s|$)/g) || []).length], ['Paragraphs', paragraphs], ['Lines', lines], ['Average word length', average], ['Longest word', longest || '—']].map(([label, value]) => <div key={label} className="badge"><strong>{label}</strong> {value}</div>)}</div>
    <div><strong>Top keywords</strong><p className="muted">{top.map(([word, count]) => `${word} (${count})`).join(' · ') || 'Type text to see frequent words.'}</p></div>
  </div>;
}

function CharacterCounter() {
  const [text, setText] = useState('');
  const limits = [['X / Twitter', 280], ['Meta title', 60], ['Meta description', 160], ['Instagram bio', 150], ['SMS', 160]] as const;
  const bytes = new TextEncoder().encode(text).length;
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
    <TextInput label="Text" value={text} onChange={setText} rows={7} />
    <div className="case-result-grid">{[['Characters', text.length], ['Without spaces', text.replace(/\s/g, '').length], ['UTF-8 bytes', bytes]].map(([label, value]) => <div className="badge" key={label}><strong>{label}</strong> {value}</div>)}</div>
    <div style={{ display: 'grid', gap: 12 }}>{limits.map(([label, limit]) => {
      const percent = Math.min(100, text.length / limit * 100);
      return <div key={label}><div className="toolbar"><strong>{label}</strong><span>{Math.max(0, limit - text.length)} remaining / {limit}</span></div><div style={{ height: 8, background: 'var(--bg-subtle)', borderRadius: 9 }}><div style={{ width: `${percent}%`, height: '100%', background: text.length > limit ? 'var(--err)' : 'var(--accent)', borderRadius: 9 }} /></div></div>;
    })}</div>
  </div>;
}

const abbreviations = ['Mr', 'Mrs', 'Ms', 'Dr', 'Prof', 'Sr', 'Jr', 'St', 'vs', 'etc', 'e.g', 'i.e', 'U.S', 'a.m', 'p.m'];
function splitSentences(text: string) {
  let protectedText = text.replace(/\b\d+\.\d+\b/g, (value) => value.replace('.', '\uE000'));
  abbreviations.forEach((abbreviation) => {
    protectedText = protectedText.replace(new RegExp(`\\b${abbreviation.replace(/\./g, '\\.')}\\.(?=\\s|$)`, 'gi'), (value) => value.replace(/\./g, '\uE000'));
  });
  return protectedText.split(/[.!?]+(?:["'”’)}\]]*)?(?:\s+|$)/).map((part) => part.replace(/\uE000/g, '.').trim()).filter(Boolean);
}
function syllables(word: string) {
  const normalized = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!normalized) return 1;
  const groups = normalized.replace(/e$/, '').match(/[aeiouy]+/g);
  return Math.max(1, groups?.length || 1);
}
function SentenceCounter() {
  const [text, setText] = useState('');
  const sentences = splitSentences(text);
  const counts = sentences.map((sentence) => words(sentence).length);
  const totalWords = counts.reduce((sum, count) => sum + count, 0);
  const syllableCount = words(text).reduce((sum, word) => sum + syllables(word), 0);
  const grade = totalWords && sentences.length ? Math.max(0, 0.39 * (totalWords / sentences.length) + 11.8 * (syllableCount / totalWords) - 15.59).toFixed(1) : '0';
  const shortest = counts.length ? Math.min(...counts) : 0;
  const longest = counts.length ? Math.max(...counts) : 0;
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
    <TextInput label="English text" value={text} onChange={setText} rows={9} />
    <div className="case-result-grid">{[['Sentences', sentences.length], ['Shortest (words)', shortest], ['Longest (words)', longest], ['Average (words)', sentences.length ? (totalWords / sentences.length).toFixed(1) : '0'], ['Flesch–Kincaid grade (approx.)', grade]].map(([label, value]) => <div className="badge" key={label}><strong>{label}</strong> {value}</div>)}</div>
    <p className="muted">Readability is an English-language estimate. Abbreviations, quoted punctuation, and non-English text can affect sentence and syllable counts.</p>
  </div>;
}

function splitWords(value: string) {
  return value.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z])([A-Z][a-z])/g, '$1 $2').match(/[\p{L}\p{N}]+/gu) ?? [];
}
function CaseConverter() {
  const [text, setText] = useState('');
  const wordsList = splitWords(text);
  const title = wordsList.map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ');
  const sentence = wordsList.map((word, index) => index ? word.toLowerCase() : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ');
  const outputs: [string, string][] = [
    ['UPPERCASE', text.toLocaleUpperCase()], ['lowercase', text.toLocaleLowerCase()], ['Title Case', title], ['Sentence case', sentence],
    ['camelCase', wordsList.map((word, index) => index ? word.charAt(0).toUpperCase() + word.slice(1).toLowerCase() : word.toLowerCase()).join('')],
    ['PascalCase', wordsList.map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join('')],
    ['snake_case', wordsList.map((word) => word.toLowerCase()).join('_')], ['kebab-case', wordsList.map((word) => word.toLowerCase()).join('-')],
    ['CONSTANT_CASE', wordsList.map((word) => word.toUpperCase()).join('_')],
    ['aLtErNaTiNg cAsE', [...text].map((char, index) => index % 2 ? char.toLowerCase() : char.toUpperCase()).join('')],
  ];
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
    <TextInput label="Text to convert" value={text} onChange={setText} rows={5} />
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 10 }}>{outputs.map(([label, value]) => <label key={label} className="tool-field">{label}<div className="toolbar"><input className="field-input code" value={value} readOnly /><button className="btn" type="button" onClick={() => void copyText(value)}>Copy</button></div></label>)}</div>
  </div>;
}

function TextDiff() {
  const [original, setOriginal] = useState('');
  const [modified, setModified] = useState('');
  const [mode, setMode] = useState<'line' | 'word'>('line');
  const [layout, setLayout] = useState<'unified' | 'side'>('unified');
  const [highlight, setHighlight] = useState(true);
  const parts = useMemo(() => mode === 'line' ? diffLines(original, modified) : diffWords(original, modified), [original, modified, mode]);
  const lineParts = useMemo(() => diffLines(original, modified), [original, modified]);
  const addedLines = lineParts.filter((part) => part.added).reduce((sum, part) => sum + (part.value.match(/\n/g)?.length || Number(Boolean(part.value))), 0);
  const removedLines = lineParts.filter((part) => part.removed).reduce((sum, part) => sum + (part.value.match(/\n/g)?.length || Number(Boolean(part.value))), 0);
  const removed = new Set(lineParts.filter((part) => part.removed).flatMap((part) => part.value.split(/\r?\n/).filter(Boolean)));
  const added = new Set(lineParts.filter((part) => part.added).flatMap((part) => part.value.split(/\r?\n/).filter(Boolean)));
  const sidePane = (value: string, changes: Set<string>, color: string) => value.split(/\r?\n/).map((line, index) => <span key={`${index}-${line}`} style={{ display: 'block', background: highlight && changes.has(line) ? color : 'transparent' }}>{line || ' '}</span>);
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
    <div className="toolbar"><label>Comparison<select className="field-input" value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}><option value="line">Lines</option><option value="word">Words</option></select></label><label>Layout<select className="field-input" value={layout} onChange={(e) => setLayout(e.target.value as typeof layout)}><option value="unified">Unified</option><option value="side">Side by side</option></select></label><label><input type="checkbox" checked={highlight} onChange={(e) => setHighlight(e.target.checked)} /> Highlight changes</label><span>+{addedLines} added · −{removedLines} removed</span></div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 10 }}><TextInput label="Original text" value={original} onChange={setOriginal} /><TextInput label="Modified text" value={modified} onChange={setModified} /></div>
    {layout === 'side'
      ? <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 10 }}><pre className="output-box code" aria-label="Original side-by-side diff" style={{ margin: 0 }}>{sidePane(original, removed, 'var(--err-bg)')}</pre><pre className="output-box code" aria-label="Modified side-by-side diff" style={{ margin: 0 }}>{sidePane(modified, added, 'var(--ok-bg)')}</pre></div>
      : <pre className="output-box code" style={{ margin: 0 }}>{parts.map((part, index) => <span key={index} style={{ color: highlight && part.added ? 'var(--ok)' : highlight && part.removed ? 'var(--err)' : 'inherit', background: highlight && part.added ? 'var(--ok-bg)' : highlight && part.removed ? 'var(--err-bg)' : 'transparent' }}>{part.value}</span>)}</pre>}
  </div>;
}

function DuplicateLines() {
  const [text, setText] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(true);
  const [trim, setTrim] = useState(true);
  const [ignoreEmpty, setIgnoreEmpty] = useState(true);
  const [sort, setSort] = useState('none');
  const lines = text.split(/\r?\n/);
  const eligible = lines.filter((line) => !(ignoreEmpty && !(trim ? line.trim() : line)));
  const seen = new Set<string>();
  const output: string[] = [];
  lines.forEach((line) => {
    const value = trim ? line.trim() : line;
    if (ignoreEmpty && !value) return;
    const key = caseSensitive ? value : value.toLocaleLowerCase();
    if (!seen.has(key)) { seen.add(key); output.push(value); }
  });
  if (sort === 'asc') output.sort((a, b) => a.localeCompare(b));
  if (sort === 'desc') output.sort((a, b) => b.localeCompare(a));
  const result = output.join('\n');
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
    <TextInput label="Lines to deduplicate" value={text} onChange={setText} />
    <div className="toolbar"><label><input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} /> Case-sensitive</label><label><input type="checkbox" checked={trim} onChange={(e) => setTrim(e.target.checked)} /> Trim whitespace</label><label><input type="checkbox" checked={ignoreEmpty} onChange={(e) => setIgnoreEmpty(e.target.checked)} /> Ignore empty</label><label>Sort<select className="field-input" value={sort} onChange={(e) => setSort(e.target.value)}><option value="none">Keep order</option><option value="asc">A–Z</option><option value="desc">Z–A</option></select></label><span>{Math.max(0, eligible.length - output.length)} duplicates removed</span></div>
    <TextInput label="Unique lines" value={result} onChange={() => {}} /><ActionButton value={result} />
  </div>;
}

function TextRepeater() {
  const [text, setText] = useState('Hello');
  const [count, setCount] = useState(3);
  const [separator, setSeparator] = useState('\n');
  const [custom, setCustom] = useState(' | ');
  const [numbered, setNumbered] = useState(false);
  const actualCount = Math.max(0, Math.min(10000, Math.floor(count || 0), Math.floor(1000000 / Math.max(1, text.length + (separator === 'custom' ? custom.length : 2)))));
  const delimiter = separator === 'custom' ? custom : separator === 'space' ? ' ' : separator === 'comma' ? ', ' : '\n';
  const output = Array.from({ length: actualCount }, (_, index) => `${numbered ? `${index + 1}. ` : ''}${text}`).join(delimiter);
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
    <TextInput label="Text or pattern" value={text} onChange={setText} rows={4} />
    <div className="toolbar"><label>Repeat count<input className="field-input" type="number" min={0} max={10000} value={count} onChange={(e) => setCount(Number(e.target.value))} /></label><label>Separator<select className="field-input" value={separator} onChange={(e) => setSeparator(e.target.value)}><option value="newline">New line</option><option value="space">Space</option><option value="comma">Comma</option><option value="custom">Custom</option></select></label>{separator === 'custom' && <input className="field-input" aria-label="Custom delimiter" value={custom} onChange={(e) => setCustom(e.target.value)} />}<label><input type="checkbox" checked={numbered} onChange={(e) => setNumbered(e.target.checked)} /> Number each copy</label><span>Maximum 10,000 repetitions / 1 MB</span></div>
    <TextInput label="Repeated output" value={output} onChange={() => {}} rows={8} /><ActionButton value={output} />
  </div>;
}

const upsideDown: Record<string, string> = { a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z', '.': '˙', ',': "'", '?': '¿', '!': '¡', "'": ',', '"': '„', '(': ')', ')': '(' };
function TextReverser() {
  const [text, setText] = useState('');
  const [mode, setMode] = useState('chars');
  const output = mode === 'chars' ? [...text].reverse().join('') : mode === 'words' ? text.split(/(\s+)/).filter(Boolean).reverse().join('') : mode === 'each-word' ? text.replace(/\S+/g, (word) => [...word].reverse().join('')) : mode === 'lines' ? text.split(/\r?\n/).reverse().join('\n') : [...text].reverse().map((char) => upsideDown[char.toLowerCase()] || char).join('');
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
    <TextInput label="Text" value={text} onChange={setText} rows={7} />
    <label className="tool-field">Reverse mode<select className="field-input" value={mode} onChange={(e) => setMode(e.target.value)}><option value="chars">Characters</option><option value="words">Word order</option><option value="each-word">Each word</option><option value="lines">Line order</option><option value="upside">Upside down approximation</option></select></label>
    <TextInput label="Result" value={output} onChange={() => {}} rows={7} /><ActionButton value={output} />
  </div>;
}

type Issue = { label: string; match: string; replacement: string };
const spelling: [RegExp, string, string][] = [
  [/\bteh\b/gi, 'teh', 'the'], [/\brecieve\b/gi, 'recieve', 'receive'], [/\bseperate\b/gi, 'seperate', 'separate'],
  [/\bdefinately\b/gi, 'definately', 'definitely'], [/\boccured\b/gi, 'occured', 'occurred'], [/\bwich\b/gi, 'wich', 'which'],
];
function GrammarChecker() {
  const [text, setText] = useState('');
  const issues: Issue[] = [];
  spelling.forEach(([pattern, match, replacement]) => { if (pattern.test(text)) issues.push({ label: `Possible spelling: “${match}” → “${replacement}”`, match, replacement }); });
  const checks: [RegExp, string, string][] = [
    [/\b(the|a|an|is|it|to|of|in)\s+\1\b/gi, 'Repeated word', '$1'],
    [/\b(very|really|quite|just|simply)\s+(\w+ly)\b/gi, 'Weak adverb (review)', '$2'],
    [/ {2,}/g, 'Repeated spaces', ' '],
    [/\s+([,.!?;:])/g, 'Space before punctuation', '$1'],
    [/\bi\b/g, 'Capitalize first-person I', 'I'],
  ];
  checks.forEach(([pattern, label, replacement]) => {
    const found = text.match(pattern);
    if (found) issues.push({ label: `${label}: “${found[0]}”`, match: found[0], replacement: found[0].replace(pattern, replacement) });
  });
  const lowercaseStart = text.match(/[.!?]\s+[a-z]/);
  if (lowercaseStart) issues.push({
    label: 'Capitalize after sentence punctuation',
    match: lowercaseStart[0],
    replacement: lowercaseStart[0].replace(/[a-z]$/, (letter) => letter.toUpperCase()),
  });
  if (/\b(?:was|were|is|are|be|been|being)\s+\w+(?:ed|en)\b/i.test(text)) issues.push({ label: 'Possible passive voice (review manually)', match: '', replacement: '' });
  const fixed = (issue: Issue) => issue.match ? text.replace(issue.match, issue.replacement) : text;
  const clarity = text.split(/[.!?]+/).filter((sentence) => words(sentence).length > 30).length;
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
    <TextInput label="Draft text" value={text} onChange={setText} rows={10} />
    <div className="toolbar"><strong>{issues.length} suggestions</strong><span>{clarity} long sentence(s) over 30 words</span></div>
    <div style={{ display: 'grid', gap: 8 }}>{issues.map((issue, index) => <div className="output-box" key={`${issue.label}-${index}`}><span>{issue.label}</span>{issue.match && <button className="btn" style={{ marginLeft: 10 }} type="button" onClick={() => setText(fixed(issue))}>Apply fix</button>}</div>)}</div>
    <p className="muted">This lightweight rule-based linter is a drafting aid, not a full grammar or spelling authority. Verify each suggestion in context.</p>
  </div>;
}

function ReadingTime() {
  const [text, setText] = useState('');
  const count = words(text).length;
  const paragraphs = text.trim() ? text.trim().split(/\n\s*\n/).length : 0;
  const time = (wpm: number) => count ? Math.max(1, Math.ceil(count / wpm)) : 0;
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
    <TextInput label="Text to estimate" value={text} onChange={setText} rows={9} />
    <div className="case-result-grid">{[['Words', count], ['Paragraphs', paragraphs], ['Slow reading (150 WPM)', `${time(150)} min`], ['Average reading (200 WPM)', `${time(200)} min`], ['Fast reading (260 WPM)', `${time(260)} min`], ['Speaking (130 WPM)', `${time(130)} min`]].map(([label, value]) => <div className="badge" key={label}><strong>{label}</strong> {value}</div>)}</div>
  </div>;
}

const passages = {
  general: 'Clear writing helps people find information, understand ideas, and decide what to do next. A useful paragraph focuses on one point, supports it with a concrete example, and uses direct language. Read your work aloud to find awkward phrases, then edit for accuracy and clarity.',
  developer: 'A reliable software tool should make its inputs, outputs, and limitations clear. Validate data before processing it, report useful errors, and keep sensitive values out of logs. Small, focused tests can catch regressions early and make future changes safer for the whole team.',
};
function TypingTest() {
  const [duration, setDuration] = useState(30);
  const [kind, setKind] = useState<'general' | 'developer'>('general');
  const [typed, setTyped] = useState('');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [finished, setFinished] = useState(false);
  const timer = useRef<number | null>(null);
  const sample = passages[kind];
  const remaining = startedAt === null ? duration : Math.max(0, duration - Math.floor((now - startedAt) / 1000));
  useEffect(() => {
    if (startedAt === null || finished) return;
    timer.current = window.setInterval(() => {
      setNow(Date.now());
      if (Date.now() - startedAt >= duration * 1000) {
        setFinished(true);
        if (timer.current !== null) window.clearInterval(timer.current);
      }
    }, 200);
    return () => { if (timer.current !== null) window.clearInterval(timer.current); };
  }, [startedAt, duration, finished]);
  const elapsed = startedAt === null ? 0 : Math.max(1, Math.min(duration, (now - startedAt) / 1000));
  const correct = [...typed].reduce((sum, char, index) => sum + Number(char === sample[index]), 0);
  const accuracy = typed.length ? Math.round(correct / typed.length * 100) : 100;
  const wpm = Math.round(correct / 5 / (elapsed / 60));
  const rawWpm = Math.round(typed.length / 5 / (elapsed / 60));
  function reset() { setTyped(''); setStartedAt(null); setFinished(false); setNow(Date.now()); }
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
    <div className="toolbar"><label>Duration<select className="field-input" value={duration} onChange={(e) => { setDuration(Number(e.target.value)); reset(); }}>{[15, 30, 60, 120].map((seconds) => <option key={seconds} value={seconds}>{seconds} seconds</option>)}</select></label><label>Passage<select className="field-input" value={kind} onChange={(e) => { setKind(e.target.value as typeof kind); reset(); }}><option value="general">General</option><option value="developer">Developer</option></select></label><button className="btn" type="button" onClick={reset}>Restart</button><span>Press Escape to restart</span></div>
    <div className="output-box code" aria-label="Typing passage">{[...sample].map((char, index) => <span key={index} style={{ color: index < typed.length ? typed[index] === char ? 'var(--ok)' : 'var(--err)' : 'var(--muted)', background: index === typed.length ? 'var(--accent-soft)' : 'transparent' }}>{char}</span>)}</div>
    <textarea className="editor" aria-label="Type the passage here" value={typed} onChange={(event) => { if (finished) return; if (startedAt === null && event.target.value) setStartedAt(Date.now()); setNow(Date.now()); setTyped(event.target.value.slice(0, sample.length)); if (event.target.value.length >= sample.length) setFinished(true); }} onKeyDown={(event) => { if (event.key === 'Escape') reset(); }} disabled={finished} placeholder="Start typing the passage above…" rows={4} autoFocus />
    <div className="case-result-grid">{[['Time remaining', `${remaining}s`], ['WPM', startedAt === null ? 0 : wpm], ['Raw WPM', startedAt === null ? 0 : rawWpm], ['Accuracy', `${accuracy}%`], ['Errors', typed.length - correct]].map(([label, value]) => <div className="badge" key={label}><strong>{label}</strong> {value}</div>)}</div>
    {finished && <p role="status">Test complete. Select Restart to try again.</p>}
  </div>;
}

interface RecognitionResult { [index: number]: { transcript: string }; isFinal: boolean }
interface RecognitionEvent { resultIndex: number; results: ArrayLike<RecognitionResult> }
interface BrowserRecognition {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void;
}
declare global {
  interface Window {
    SpeechRecognition?: new () => BrowserRecognition;
    webkitSpeechRecognition?: new () => BrowserRecognition;
  }
}
function SpeechToText() {
  const [transcript, setTranscript] = useState('');
  const [interim, setInterim] = useState('');
  const [language, setLanguage] = useState('en-US');
  const [notice, setNotice] = useState('');
  const [listening, setListening] = useState(false);
  const recognition = useRef<BrowserRecognition | null>(null);
  function start() {
    const API = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!API) { setNotice('Speech recognition is not supported in this browser. Try a current browser with SpeechRecognition support.'); return; }
    const instance = new API();
    instance.lang = language;
    instance.continuous = true;
    instance.interimResults = true;
    const punctuation = (value: string) => value
      .replace(/\b(new line|newline)\b/gi, '\n')
      .replace(/\b(period|full stop)\b/gi, '.')
      .replace(/\b(comma)\b/gi, ',')
      .replace(/\b(question mark)\b/gi, '?')
      .replace(/\b(exclamation mark|exclamation point)\b/gi, '!');
    instance.onresult = (event) => {
      let interimText = '';
      let finalText = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result.isFinal) finalText += punctuation(result[0].transcript);
        else interimText += punctuation(result[0].transcript);
      }
      if (finalText) setTranscript((value) => `${value}${value && !/\s$/.test(value) ? ' ' : ''}${finalText.trim()}`);
      setInterim(interimText);
    };
    instance.onerror = (event) => { setNotice(`Speech recognition error: ${event.error}. Check microphone permission and try again.`); setListening(false); };
    instance.onend = () => { setListening(false); setInterim(''); };
    recognition.current = instance;
    setNotice('');
    setListening(true);
    instance.start();
  }
  function stop() { recognition.current?.stop(); setListening(false); }
  const download = () => downloadText('transcript.txt', transcript);
  return <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
    <div className="toolbar"><label>Recognition language<select className="field-input" value={language} onChange={(e) => setLanguage(e.target.value)} disabled={listening}>{[['en-US', 'English (US)'], ['en-IN', 'English (India)'], ['en-GB', 'English (UK)'], ['hi-IN', 'Hindi (India)'], ['es-ES', 'Spanish'], ['fr-FR', 'French']].map(([value, name]) => <option value={value} key={value}>{name}</option>)}</select></label><button className="btn btn-primary" type="button" onClick={listening ? stop : start}>{listening ? 'Stop dictation' : 'Start dictation'}</button><button className="btn" type="button" onClick={() => { setTranscript(''); setInterim(''); }}>Clear</button><button className="btn" type="button" onClick={download} disabled={!transcript}>Download .txt</button></div>
    {notice && <p role="status" className="muted">{notice}</p>}
    <TextInput label="Transcript" value={transcript} onChange={setTranscript} rows={10} />
    {interim && <p aria-live="polite" className="muted">Interim: {interim}</p>}
    <p className="muted">Browser speech recognition may use the browser vendor’s service to process audio. Check the browser privacy policy before dictating sensitive information.</p>
  </div>;
}

export default function TextWritingTools({ tool }: Props) {
  const tools: Record<string, () => ReactElement> = {
    'word-counter': WordCounter,
    'character-counter': CharacterCounter,
    'sentence-counter': SentenceCounter,
    'case-converter': CaseConverter,
    'text-diff': TextDiff,
    'duplicate-lines': DuplicateLines,
    'text-repeater': TextRepeater,
    'text-reverser': TextReverser,
    'grammar-checker': GrammarChecker,
    'reading-time': ReadingTime,
    'typing-speed': TypingTest,
    'speech-to-text': SpeechToText,
  };
  const Component = tools[tool.id];
  return Component ? <Component /> : <p role="alert">This writing tool is not configured.</p>;
}
