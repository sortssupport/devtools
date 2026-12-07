import { useEffect, useState } from 'react';
import createDOMPurify from 'dompurify';

type TemplateKey = 'flowchart' | 'sequence' | 'er' | 'state';
const templates: Record<TemplateKey, { label: string; source: string }> = {
  flowchart: { label: 'Flowchart', source: `flowchart TD
  A([Start]) --> B{Valid input?}
  B -- Yes --> C[Process request]
  B -- No --> D[Show validation error]
  C --> E([Done])
  D --> E` },
  sequence: { label: 'Sequence Diagram', source: `sequenceDiagram
  participant Browser
  participant API
  Browser->>API: Send request
  API-->>Browser: Return response
  Browser->>Browser: Render result` },
  er: { label: 'ER Diagram', source: `erDiagram
  CUSTOMER ||--o{ ORDER : places
  ORDER ||--|{ ORDER_ITEM : contains
  PRODUCT ||--o{ ORDER_ITEM : appears_in
  CUSTOMER {
    int id PK
    string email
  }
  ORDER {
    int id PK
    int customer_id FK
  }` },
  state: { label: 'State Diagram', source: `stateDiagram-v2
  [*] --> Idle
  Idle --> Loading: submit
  Loading --> Success: response 200
  Loading --> Error: request failed
  Error --> Loading: retry
  Success --> [*]` },
};

let renderSequence = 0;

function download(content: BlobPart, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function MermaidDiagramEditor() {
  const [template, setTemplate] = useState<TemplateKey>('flowchart');
  const [source, setSource] = useState(templates.flowchart.source);
  const [svg, setSvg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      if (!source.trim()) {
        setSvg('');
        setError('Enter Mermaid diagram syntax to preview.');
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const mermaid = (await import('mermaid')).default;
        mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', suppressErrorRendering: true, theme: 'default' });
        const result = await mermaid.render(`devtools-diagram-${++renderSequence}`, source);
        const purifier = createDOMPurify(window);
        const safeSvg = purifier.sanitize(result.svg, { USE_PROFILES: { svg: true, svgFilters: true } });
        if (active) {
          setSvg(safeSvg);
          setError('');
        }
      } catch (cause) {
        if (active) {
          setSvg('');
          setError(cause instanceof Error ? cause.message : 'Mermaid could not render this diagram.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 180);
    return () => { active = false; window.clearTimeout(timer); };
  }, [source]);

  const downloadPng = async () => {
    if (!svg) return;
    let imageUrl = '';
    try {
      imageUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
      const image = new Image();
      image.src = imageUrl;
      await image.decode();
      const scale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = (image.naturalWidth || 1200) * scale;
      canvas.height = (image.naturalHeight || 800) * scale;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('The browser could not create a PNG canvas.');
      context.scale(scale, scale);
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0);
      canvas.toBlob((blob) => {
        if (blob) download(blob, 'diagram.png', 'image/png');
        else setError('The browser could not encode the diagram as PNG.');
      }, 'image/png');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to export a PNG image.');
    } finally {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    }
  };

  return (
    <div className="panel tool-workspace diagram-workspace" style={{ display: 'grid', gap: 14 }}>
      <div className="diagram-toolbar">
        <label className="tool-field">Template
          <select className="field-input" value={template} onChange={(event) => {
            const next = event.target.value as TemplateKey;
            setTemplate(next);
            setSource(templates[next].source);
          }} aria-label="Diagram template">
            {Object.entries(templates).map(([key, item]) => <option value={key} key={key}>{item.label}</option>)}
          </select>
        </label>
        <div className="toolbar-group">
          <button className="btn" type="button" onClick={() => setZoom((value) => Math.max(0.5, value - 0.1))} aria-label="Zoom out">−</button>
          <span className="muted" aria-live="polite">{Math.round(zoom * 100)}%</span>
          <button className="btn" type="button" onClick={() => setZoom((value) => Math.min(2, value + 0.1))} aria-label="Zoom in">+</button>
          <button className="btn" type="button" onClick={() => setZoom(1)}>Reset zoom</button>
          <button className="btn" type="button" onClick={() => download(svg, 'diagram.svg', 'image/svg+xml')} disabled={!svg}>Download SVG</button>
          <button className="btn" type="button" onClick={() => void downloadPng()} disabled={!svg}>Download PNG</button>
        </div>
      </div>
      <div className="diagram-split">
        <label className="tool-field">Mermaid source
          <textarea className="editor code" rows={20} value={source} onChange={(event) => setSource(event.target.value)} aria-label="Mermaid source" spellCheck={false} />
        </label>
        <section className="diagram-preview-wrap" aria-label="Rendered Mermaid diagram">
          <div className="tool-label-row"><strong>Live preview</strong><span className="muted" aria-live="polite">{loading ? 'Rendering...' : error ? 'Needs attention' : 'Ready'}</span></div>
          {error ? <p className="field-error" role="alert">{error}</p> : <div className="diagram-canvas" style={{ transform: `scale(${zoom})` }} dangerouslySetInnerHTML={{ __html: svg }} />}
        </section>
      </div>
      <p className="muted" style={{ margin: 0, fontSize: 12 }}>Diagrams are rendered locally. Generated SVG is sanitized before previewing; do not include sensitive data in a downloaded diagram shared with others.</p>
    </div>
  );
}
