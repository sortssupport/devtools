import { useMemo, useState } from 'react';

function wordsFor(value: string) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .match(/[\p{L}\p{N}]+/gu) ?? [];
}

function titleCase(words: string[]) {
  return words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

function convert(value: string) {
  const words = wordsFor(value);
  const title = titleCase(words);
  return {
    camel: words.map((word, index) => index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1)).join(''),
    pascal: words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(''),
    snake: words.join('_'),
    screaming: words.join('_').toUpperCase(),
    kebab: words.join('-'),
    title,
    slug: words.join('-'),
  };
}

const resultLabels = [
  ['camel', 'camelCase'],
  ['pascal', 'PascalCase'],
  ['snake', 'snake_case'],
  ['screaming', 'SCREAMING_SNAKE_CASE'],
  ['kebab', 'kebab-case'],
  ['title', 'Title Case'],
  ['slug', 'SEO URL slug'],
] as const;

export default function TextCaseSlugGenerator() {
  const [input, setInput] = useState('HTTPResponseCode\nuser profile ID\nCrème brûlée');
  const rows = useMemo(() => input.split(/\r?\n/).filter((line) => line.trim()).map((line) => ({ source: line, ...convert(line) })), [input]);

  return (
    <div className="panel tool-workspace" style={{ display: 'grid', gap: 16 }}>
      <label className="tool-field">Text or variable names (one per line)
        <textarea className="editor code" rows={7} value={input} onChange={(event) => setInput(event.target.value)} aria-label="Text case input" spellCheck={false} />
      </label>
      {rows.map((row, index) => (
        <section className="case-result-card" key={`${row.source}-${index}`}>
          <h2>{row.source}</h2>
          <div className="case-result-grid">
            {resultLabels.map(([key, label]) => (
              <label className="tool-field" key={key}>{label}
                <input className="field-input code" value={row[key]} readOnly aria-label={`${label} output for ${row.source}`} />
              </label>
            ))}
          </div>
        </section>
      ))}
      {!rows.length && <p className="muted">Enter text to see the converted naming styles.</p>}
      <p className="muted" style={{ margin: 0, fontSize: 12 }}>Accents are normalized in URL slugs. Review identifiers against your language's reserved words and naming rules.</p>
    </div>
  );
}
