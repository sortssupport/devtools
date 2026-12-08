import { useMemo, useState } from 'react';

function wordsFor(value: string, lowercase = true) {
  const transliteration: Record<string, string> = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
    α: 'a', β: 'b', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'i', θ: 'th', ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'x', ο: 'o', π: 'p', ρ: 'r', σ: 's', ς: 's', τ: 't', υ: 'y', φ: 'f', χ: 'ch', ψ: 'ps', ω: 'o',
  };
  const separated = value.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z])([A-Z][a-z])/g, '$1 $2');
  const transliterated = [...separated]
    .map((char) => {
      const converted = transliteration[char.toLocaleLowerCase()] ?? char;
      return !lowercase && char !== char.toLocaleLowerCase() ? converted.toLocaleUpperCase() : converted;
    })
    .join('')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '');
  return (lowercase ? transliterated.toLowerCase() : transliterated)
    .match(/[\p{L}\p{N}]+/gu) ?? [];
}

function titleCase(words: string[]) {
  return words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

const stopWords = new Set('a an and as at but by for from in into is it of on or the to with'.split(' '));

function convert(value: string, separator: '-' | '_', lowercase: boolean, removeStopWords: boolean) {
  const words = wordsFor(value);
  const slugWords = wordsFor(value, lowercase);
  const filteredSlugWords = removeStopWords ? slugWords.filter((word) => !stopWords.has(word.toLowerCase())) : slugWords;
  const slug = filteredSlugWords.join(separator);
  const title = titleCase(words);
  return {
    camel: words.map((word, index) => index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1)).join(''),
    pascal: words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(''),
    snake: words.join('_'),
    screaming: words.join('_').toUpperCase(),
    kebab: words.join('-'),
    title,
    slug,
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
  const [separator, setSeparator] = useState<'-' | '_'>('-');
  const [lowercase, setLowercase] = useState(true);
  const [removeStopWords, setRemoveStopWords] = useState(false);
  const rows = useMemo(() => input.split(/\r?\n/).filter((line) => line.trim()).map((line) => ({ source: line, ...convert(line, separator, lowercase, removeStopWords) })), [input, separator, lowercase, removeStopWords]);

  return (
    <div className="panel tool-workspace" style={{ display: 'grid', gap: 16 }}>
      <label className="tool-field">Text or variable names (one per line)
        <textarea className="editor code" rows={7} value={input} onChange={(event) => setInput(event.target.value)} aria-label="Text case input" spellCheck={false} />
      </label>
      <div className="toolbar">
        <label>Slug separator <select className="field-input" value={separator} onChange={(event) => setSeparator(event.target.value as '-' | '_')}><option value="-">Hyphen (-)</option><option value="_">Underscore (_)</option></select></label>
        <label><input type="checkbox" checked={lowercase} onChange={(event) => setLowercase(event.target.checked)} /> Lowercase slug</label>
        <label><input type="checkbox" checked={removeStopWords} onChange={(event) => setRemoveStopWords(event.target.checked)} /> Remove common stop words</label>
      </div>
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
      <p className="muted" style={{ margin: 0, fontSize: 12 }}>Slug generation handles common Latin accents, Greek, and Cyrillic characters. Review transliteration and route collisions for your language and application.</p>
    </div>
  );
}
