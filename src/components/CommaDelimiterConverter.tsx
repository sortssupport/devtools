import { useMemo, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import CopyButton from './CopyButton';

type DelimiterChoice = 'newline' | 'comma' | 'pipe' | 'semicolon' | 'tab' | 'custom';
type QuoteStyle = 'none' | 'single' | 'double' | 'backtick';
type WrapperStyle = 'none' | 'in' | 'not-in' | 'array' | 'json' | 'parentheses';

const delimiterChoices: { value: DelimiterChoice; label: string }[] = [
  { value: 'newline', label: 'Newline' },
  { value: 'comma', label: 'Comma (,)' },
  { value: 'pipe', label: 'Pipe (|)' },
  { value: 'semicolon', label: 'Semicolon (;)' },
  { value: 'tab', label: 'Tab' },
  { value: 'custom', label: 'Custom' },
];

function getDelimiter(choice: DelimiterChoice, custom: string) {
  if (choice === 'newline') return '\n';
  if (choice === 'comma') return ',';
  if (choice === 'pipe') return '|';
  if (choice === 'semicolon') return ';';
  if (choice === 'tab') return '\t';
  return custom;
}

function unwrapValue(source: string): { value: string; jsonItems?: string[] } {
  const text = source.trim();
  if (text.startsWith('[') && text.endsWith(']')) {
    try {
      const parsed: unknown = JSON.parse(text);
      if (Array.isArray(parsed)) {
        return {
          value: '',
          jsonItems: parsed.map((item) => typeof item === 'string' ? item : JSON.stringify(item)),
        };
      }
    } catch {
      return { value: text.slice(1, -1) };
    }
    return { value: text.slice(1, -1) };
  }

  const sqlList = text.match(/^(?:NOT\s+IN|IN)\s*\(([\s\S]*)\)$/i);
  if (sqlList) return { value: sqlList[1] };
  const pgArray = text.match(/^ARRAY\s*\[([\s\S]*)\]$/i);
  if (pgArray) return { value: pgArray[1] };
  const parentheses = text.match(/^\(([\s\S]*)\)$/);
  if (parentheses) return { value: parentheses[1] };
  return { value: text };
}

function splitDelimited(source: string, delimiter: string) {
  if (!delimiter) return source.split(/\r\n|\r|\n/);
  const text = delimiter === '\n' ? source.replace(/\r\n?/g, '\n') : source;
  const values: string[] = [];
  let value = '';
  let quote = '';

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quote) {
      if (character === quote && text[index + 1] === quote) {
        value += quote;
        index += 1;
      } else if (character === quote) {
        quote = '';
      } else if (character === '\\' && text[index + 1] === quote) {
        value += quote;
        index += 1;
      } else {
        value += character;
      }
      continue;
    }

    if ((character === "'" || character === '"' || character === '`') && value.trim() === '') {
      quote = character;
    } else if (text.startsWith(delimiter, index)) {
      values.push(value);
      value = '';
      index += delimiter.length - 1;
    } else {
      value += character;
    }
  }
  values.push(value);
  return values;
}

function quoteItem(value: string, style: QuoteStyle) {
  if (style === 'none') return value;
  if (style === 'single') return `'${value.replace(/'/g, "''")}'`;
  if (style === 'double') return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
  return `\`${value.replace(/`/g, '``')}\``;
}

function applyWrapper(value: string, style: WrapperStyle) {
  if (!value) return '';
  if (style === 'in') return `IN (${value})`;
  if (style === 'not-in') return `NOT IN (${value})`;
  if (style === 'array') return `ARRAY[${value}]`;
  if (style === 'parentheses') return `(${value})`;
  return value;
}

export default function CommaDelimiterConverter() {
  const [input, setInput] = useState('alpha\nbeta\ngamma');
  const [inputDelimiter, setInputDelimiter] = useState<DelimiterChoice>('newline');
  const [outputDelimiter, setOutputDelimiter] = useState<DelimiterChoice>('comma');
  const [customInputDelimiter, setCustomInputDelimiter] = useState('|');
  const [customOutputDelimiter, setCustomOutputDelimiter] = useState('|');
  const [quoteStyle, setQuoteStyle] = useState<QuoteStyle>('none');
  const [wrapperStyle, setWrapperStyle] = useState<WrapperStyle>('none');
  const [trimValues, setTrimValues] = useState(true);
  const [removeEmpty, setRemoveEmpty] = useState(true);
  const [removeDuplicates, setRemoveDuplicates] = useState(false);

  const conversion = useMemo(() => {
    if ((inputDelimiter === 'custom' && !customInputDelimiter) || (outputDelimiter === 'custom' && !customOutputDelimiter)) {
      return { items: [], output: '', error: 'Enter a non-empty custom delimiter.' };
    }
    const unwrapped = unwrapValue(input);
    const inputSeparator = getDelimiter(inputDelimiter, customInputDelimiter);
    const outputSeparator = getDelimiter(outputDelimiter, customOutputDelimiter);
    let items = unwrapped.jsonItems ?? splitDelimited(unwrapped.value, inputSeparator);
    if (trimValues) items = items.map((item) => item.trim());
    if (removeEmpty) items = items.filter((item) => item.length > 0);
    if (removeDuplicates) items = [...new Set(items)];

    if (!items.length) return { items, output: '', error: '' };
    if (wrapperStyle === 'json') return { items, output: JSON.stringify(items, null, 2), error: '' };
    const joined = items.map((item) => quoteItem(item, quoteStyle)).join(outputSeparator);
    return { items, output: applyWrapper(joined, wrapperStyle), error: '' };
  }, [input, inputDelimiter, outputDelimiter, customInputDelimiter, customOutputDelimiter, quoteStyle, wrapperStyle, trimValues, removeEmpty, removeDuplicates]);

  const swap = () => {
    if (!conversion.output) return;
    setInput(conversion.output);
    setInputDelimiter(outputDelimiter);
    setOutputDelimiter(inputDelimiter);
    setQuoteStyle('none');
    setWrapperStyle('none');
  };

  return (
    <div className="panel tool-workspace" style={{ display: 'grid', gap: 14 }}>
      <div className="tool-settings-grid">
        <label className="tool-field">Input delimiter
          <select className="field-input" value={inputDelimiter} onChange={(event) => setInputDelimiter(event.target.value as DelimiterChoice)}>
            {delimiterChoices.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
          </select>
        </label>
        <label className="tool-field">Output delimiter
          <select className="field-input" value={outputDelimiter} onChange={(event) => setOutputDelimiter(event.target.value as DelimiterChoice)}>
            {delimiterChoices.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
          </select>
        </label>
        <label className="tool-field">Quote values
          <select className="field-input" value={quoteStyle} onChange={(event) => setQuoteStyle(event.target.value as QuoteStyle)}>
            <option value="none">None</option><option value="single">Single quotes</option>
            <option value="double">Double quotes</option><option value="backtick">Backticks</option>
          </select>
        </label>
        <label className="tool-field">Wrap output
          <select className="field-input" value={wrapperStyle} onChange={(event) => setWrapperStyle(event.target.value as WrapperStyle)}>
            <option value="none">None</option><option value="in">SQL IN (...)</option>
            <option value="not-in">SQL NOT IN (...)</option><option value="array">PostgreSQL ARRAY[...]</option>
            <option value="json">JSON Array [...]</option><option value="parentheses">Parentheses (...)</option>
          </select>
        </label>
      </div>
      {(inputDelimiter === 'custom' || outputDelimiter === 'custom') && (
        <div className="tool-settings-grid">
          {inputDelimiter === 'custom' && <label className="tool-field">Custom input delimiter<input className="field-input" value={customInputDelimiter} onChange={(event) => setCustomInputDelimiter(event.target.value)} aria-label="Custom input delimiter" /></label>}
          {outputDelimiter === 'custom' && <label className="tool-field">Custom output delimiter<input className="field-input" value={customOutputDelimiter} onChange={(event) => setCustomOutputDelimiter(event.target.value)} aria-label="Custom output delimiter" /></label>}
        </div>
      )}
      <div className="tool-options" aria-label="Data cleanup options">
        <label><input type="checkbox" checked={trimValues} onChange={(event) => setTrimValues(event.target.checked)} /> Trim whitespace</label>
        <label><input type="checkbox" checked={removeEmpty} onChange={(event) => setRemoveEmpty(event.target.checked)} /> Remove empty values</label>
        <label><input type="checkbox" checked={removeDuplicates} onChange={(event) => setRemoveDuplicates(event.target.checked)} /> Remove duplicates</label>
        <span className="badge" aria-live="polite">{conversion.items.length} items</span>
      </div>
      {conversion.error && <p className="field-error" role="alert">{conversion.error}</p>}
      <div className="tool-panels">
        <label className="tool-field">Input
          <textarea className="editor code" rows={10} value={input} onChange={(event) => setInput(event.target.value)} aria-label="Delimited list input" spellCheck={false} />
        </label>
        <label className="tool-field">Output
          <textarea className="editor code" rows={10} value={conversion.output} readOnly aria-label="Converted list output" spellCheck={false} />
        </label>
      </div>
      <div className="toolbar">
        <div className="toolbar-group">
          <button type="button" className="btn" onClick={swap} disabled={!conversion.output}>
            <ArrowLeftRight size={14} /> Swap Input/Output
          </button>
        </div>
        <div className="toolbar-group"><CopyButton text={conversion.output} /></div>
      </div>
    </div>
  );
}
