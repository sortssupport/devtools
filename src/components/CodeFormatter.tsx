import { useState } from 'react';

type Language = 'html' | 'css' | 'javascript';

interface Props {
  language: Language;
}

const samples: Record<Language, string> = {
  html: '<main><h1>DevTools</h1><p>Browser-local developer tools</p></main>',
  css: '/* Sample */ .card{color:#222;padding:16px;margin:0 auto}',
  javascript: 'function greet(name){const message=`Hello, ${name}`;return message;}',
};

function minifyCss(source: string) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s*([{}:;,>])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

function formatCss(source: string, indentSize: number) {
  const output: string[] = [];
  let token = '';
  let level = 0;
  let quote = '';
  let comment = false;
  let parens = 0;
  const flush = () => {
    const value = token.trim();
    if (value) output.push(`${' '.repeat(level * indentSize)}${value}`);
    token = '';
  };
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];
    if (comment) {
      token += char;
      if (char === '*' && next === '/') {
        token += next;
        index += 1;
        comment = false;
      }
      continue;
    }
    if (quote) {
      token += char;
      if (char === '\\') {
        token += next || '';
        index += 1;
      } else if (char === quote) quote = '';
      continue;
    }
    if (char === '/' && next === '*') {
      token += '/*';
      index += 1;
      comment = true;
    } else if (char === '"' || char === "'") {
      quote = char;
      token += char;
    } else if (char === '(') {
      parens += 1;
      token += char;
    } else if (char === ')') {
      parens = Math.max(0, parens - 1);
      token += char;
    } else if (char === '{' && parens === 0) {
      token = `${token.trim()} {`;
      flush();
      level += 1;
    } else if (char === '}' && parens === 0) {
      flush();
      level = Math.max(0, level - 1);
      output.push(`${' '.repeat(level * indentSize)}}`);
    } else if (char === ';' && parens === 0) {
      token += ';';
      flush();
    } else token += char;
  }
  flush();
  return output.join('\n');
}

function formatHtml(source: string, indentSize: number) {
  const parsed = new DOMParser().parseFromString(source, 'text/html');
  const markup = `<!doctype html>\n${parsed.documentElement.outerHTML}`.replace(/>\s*</g, '>\n<');
  const voidTags = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
  let level = 0;
  return markup.split('\n').map((rawLine) => {
    const line = rawLine.trim();
    if (!line) return '';
    const closing = /^<\//.test(line);
    if (closing) level = Math.max(0, level - 1);
    const formatted = `${' '.repeat(level * indentSize)}${line}`;
    const tag = line.match(/^<([a-z][\w:-]*)\b/i)?.[1]?.toLowerCase();
    const hasSameLineClose = tag && new RegExp(`<\\/${tag}\\s*>`, 'i').test(line);
    if (tag && !closing && !voidTags.has(tag) && !/\/\s*>$/.test(line) && !hasSameLineClose) level += 1;
    return formatted;
  }).filter(Boolean).join('\n');
}

function minifyJavaScript(source: string) {
  let output = '';
  let quote = '';
  let lineComment = false;
  let blockComment = false;
  let escape = false;

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];

    if (lineComment) {
      if (char === '\n') {
        lineComment = false;
        output += ' ';
      }
      continue;
    }
    if (blockComment) {
      if (char === '*' && next === '/') {
        blockComment = false;
        index += 1;
      }
      continue;
    }
    if (quote) {
      output += char;
      if (escape) {
        escape = false;
      } else if (char === '\\') {
        escape = true;
      } else if (char === quote) {
        quote = '';
      }
      continue;
    }
    if (char === '/' && next === '/') {
      lineComment = true;
      index += 1;
      continue;
    }
    if (char === '/' && next === '*') {
      blockComment = true;
      index += 1;
      continue;
    }
    if (char === '"' || char === "'" || char === '`') {
      quote = char;
      output += char;
      continue;
    }
    if (/\s/.test(char)) {
      if (output && !/\s$/.test(output) && next && /[\w$)\]}'".]/.test(next)) output += ' ';
      continue;
    }
    output += char;
  }
  return output.replace(/\s*([{};,:[\]()<>?+\-*\/%=!&|])\s*/g, '$1').replace(/;\}/g, '}').trim();
}

function formatJavaScript(source: string, indentSize: number) {
  let level = 0;
  let quote = '';
  let escape = false;
  const lines: string[] = [];
  let line = '';

  const compact = minifyJavaScript(source);
  for (let index = 0; index < compact.length; index += 1) {
    const char = compact[index];
    if (quote) {
      line += char;
      if (escape) escape = false;
      else if (char === '\\') escape = true;
      else if (char === quote) quote = '';
      continue;
    }
    if (char === '"' || char === "'" || char === '`') {
      quote = char;
      line += char;
      continue;
    }
    if (char === '{') {
      line = line.trim();
      if (line) lines.push(`${' '.repeat(level * indentSize)}${line}`);
      lines.push(`${' '.repeat(level * indentSize)}{`);
      level += 1;
      line = '';
    } else if (char === '}') {
      if (line.trim()) lines.push(`${' '.repeat(level * indentSize)}${line.trim()}`);
      level = Math.max(0, level - 1);
      lines.push(`${' '.repeat(level * indentSize)}}`);
      line = '';
    } else if (char === ';') {
      line += char;
      lines.push(`${' '.repeat(level * indentSize)}${line.trim()}`);
      line = '';
    } else {
      line += char;
    }
  }
  if (line.trim()) lines.push(`${' '.repeat(level * indentSize)}${line.trim()}`);
  return lines.join('\n');
}

function validateHtml(source: string) {
  const voidTags = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
  const autoClosingTags = new Set(['li', 'dt', 'dd', 'p', 'option', 'tr', 'td', 'th']);
  const stack: string[] = [];
  const tokens = source.match(/<!--[\s\S]*?-->|<\/?[a-z][^>]*>/gi) || [];
  for (const token of tokens) {
    if (token.startsWith('<!--')) continue;
    const name = token.match(/^<\/?([a-z][\w:-]*)/i)?.[1]?.toLowerCase();
    if (!name || voidTags.has(name) || /\/\s*>$/.test(token)) continue;
    if (token.startsWith('</')) {
      const index = stack.lastIndexOf(name);
      if (index < 0) return `Unexpected closing tag </${name}>`;
      stack.splice(index);
      continue;
    }
    if (autoClosingTags.has(name) && stack[stack.length - 1] === name) stack.pop();
    stack.push(name);
  }
  return stack.length ? `Missing closing tag for <${stack[stack.length - 1]}>` : '';
}

export default function CodeFormatter({ language }: Props) {
  const [source, setSource] = useState(samples[language]);
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [indent, setIndent] = useState(2);
  const [saved, setSaved] = useState<number | null>(null);

  const format = async (minify: boolean) => {
    setError('');
    setSaved(null);
    try {
      if (language === 'html') {
        const validation = validateHtml(source);
        if (validation) {
          setError(validation);
          return;
        }
        setOutput(formatHtml(source, indent));
      } else if (language === 'css') {
        const result = minify ? minifyCss(source) : formatCss(source, indent);
        setOutput(result);
        if (minify) {
          const originalSize = new TextEncoder().encode(source).length;
          const savedSize = originalSize ? ((originalSize - new TextEncoder().encode(result).length) / originalSize) * 100 : 0;
          setSaved(Math.max(0, savedSize));
        }
      } else if (minify) {
        const result = minifyJavaScript(source);
        if (!result) throw new Error('JavaScript could not be minified.');
        setOutput(result);
        const originalSize = new TextEncoder().encode(source).length;
        const savedSize = originalSize ? ((originalSize - new TextEncoder().encode(result).length) / originalSize) * 100 : 0;
        setSaved(Math.max(0, savedSize));
      } else {
        const result = formatJavaScript(source, indent);
        if (!result) throw new Error('JavaScript could not be formatted.');
        setOutput(result);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
      setOutput('');
    }
  };

  const label = language === 'javascript' ? 'JavaScript' : language.toUpperCase();
  return (
    <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
      <label>Indentation
        <select className="field-input" value={indent} onChange={(event) => setIndent(Number(event.target.value))}>
          <option value={2}>2 spaces</option><option value={4}>4 spaces</option>
        </select>
      </label>
      <textarea className="field-input code" aria-label={`${label} input`} rows={10} value={source} onChange={(event) => setSource(event.target.value)} />
      <div className="toolbar">
        <button className="btn" type="button" onClick={() => void format(false)}>Beautify</button>
        {language !== 'html' && <button className="btn" type="button" onClick={() => void format(true)}>Minify</button>}
        {language === 'html' && <button className="btn" type="button" onClick={() => void format(false)}>Validate tags &amp; format</button>}
      </div>
      {error && <p role="alert" style={{ color: 'var(--err)' }}>{error}</p>}
      {saved !== null && <p className="muted" aria-live="polite">Byte size reduced by {saved.toFixed(1)}%.</p>}
      <textarea className="field-input code" aria-label={`${label} output`} rows={10} readOnly value={output} />
    </div>
  );
}
