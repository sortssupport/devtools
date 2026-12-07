import { useEffect, useMemo, useState } from 'react';
import { marked } from 'marked';
import createDOMPurify from 'dompurify';

function download(content: string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function MarkdownEditor() {
  const [markdown, setMarkdown] = useState('# DevTools\n\nWrite **Markdown** here to see a safe live preview.\n\n- Lists\n- Links and headings');
  const [preview, setPreview] = useState('');
  const [html, setHtml] = useState('');
  const words = useMemo(() => markdown.trim() ? markdown.trim().split(/\s+/).length : 0, [markdown]);

  useEffect(() => {
    let active = true;
    const render = async () => {
      const rendered = await marked.parse(markdown);
      const purifier = createDOMPurify(window);
      const safe = purifier.sanitize(rendered);
      if (active) {
        setPreview(safe);
        setHtml(safe);
      }
    };
    void render();
    return () => { active = false; };
  }, [markdown]);

  return (
    <div className="panel tool-workspace" style={{ display: 'grid', gap: 12 }}>
      <div className="muted" aria-live="polite">{words} words · {markdown.length} characters</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 12 }}>
        <label>Markdown
          <textarea className="field-input code" aria-label="Markdown source" rows={18} value={markdown} onChange={(event) => setMarkdown(event.target.value)} />
        </label>
        <section className="panel" aria-label="Sanitized HTML preview" style={{ padding: 12, minHeight: 300, overflow: 'auto' }}>
          <h2>Live preview</h2>
          <div dangerouslySetInnerHTML={{ __html: preview }} />
        </section>
      </div>
      <div className="toolbar">
        <button className="btn" type="button" onClick={() => download(markdown, 'document.md', 'text/markdown')}>Export .md</button>
        <button className="btn" type="button" onClick={() => download(`<!doctype html><meta charset="utf-8"><article>${html}</article>`, 'document.html', 'text/html')}>Export sanitized .html</button>
      </div>
      <p className="muted">Preview HTML is sanitized in your browser before rendering.</p>
    </div>
  );
}
