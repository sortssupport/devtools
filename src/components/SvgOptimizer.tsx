import { useEffect, useMemo, useState } from 'react';
import { optimize } from 'svgo/browser';
import CopyButton from './CopyButton';

type PreviewBackground = 'light' | 'dark' | 'checker';
const example = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="80" viewBox="0 0 160 80">
  <!-- Demo artwork -->
  <g>
    <rect x="4" y="4" width="152" height="72" rx="12" fill="#4f46e5" />
    <text x="80" y="48" text-anchor="middle" fill="#fff" font-family="Arial" font-size="18">DevTools</text>
  </g>
</svg>`;

function dataUri(svg: string) {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function byteSize(value: string) {
  return new TextEncoder().encode(value).length;
}

function downloadSvg(value: string) {
  const url = URL.createObjectURL(new Blob([value], { type: 'image/svg+xml' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'optimized.svg';
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function SvgOptimizer() {
  const [source, setSource] = useState(example);
  const [optimized, setOptimized] = useState('');
  const [error, setError] = useState('');
  const [background, setBackground] = useState<PreviewBackground>('checker');
  const originalBytes = useMemo(() => byteSize(source), [source]);
  const optimizedBytes = useMemo(() => byteSize(optimized), [optimized]);
  const percentSaved = originalBytes ? ((originalBytes - optimizedBytes) / originalBytes * 100) : 0;

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (!source.trim()) {
        setOptimized('');
        setError('Paste SVG markup to optimize.');
        return;
      }
      try {
        const result = optimize(source, { multipass: true });
        if (!result.data.trim().startsWith('<svg')) throw new Error('Input must be an SVG document.');
        if (active) {
          setOptimized(result.data);
          setError('');
        }
      } catch (cause) {
        if (active) {
          setOptimized('');
          setError(cause instanceof Error ? cause.message : 'Unable to optimize this SVG.');
        }
      }
    }, 150);
    return () => { active = false; window.clearTimeout(timer); };
  }, [source]);

  const cssDataUri = `url("${dataUri(optimized)}")`;

  return (
    <div className="panel tool-workspace" style={{ display: 'grid', gap: 14 }}>
      <div className="tool-panels">
        <label className="tool-field">SVG source
          <textarea className="editor code" rows={16} value={source} onChange={(event) => setSource(event.target.value)} aria-label="SVG source" spellCheck={false} />
        </label>
        <label className="tool-field">Optimized SVG
          <textarea className="editor code" rows={16} value={optimized} readOnly aria-label="Optimized SVG output" spellCheck={false} />
        </label>
      </div>
      {error && <p className="field-error" role="alert">{error}</p>}
      {optimized && <div className="svg-size-stats" aria-live="polite">
        <span>Original: <strong>{originalBytes.toLocaleString()} bytes</strong></span>
        <span>Optimized: <strong>{optimizedBytes.toLocaleString()} bytes</strong></span>
        <span className={percentSaved >= 0 ? 'contrast-pass' : 'contrast-fail'}>{percentSaved >= 0 ? `${percentSaved.toFixed(1)}% saved` : `${Math.abs(percentSaved).toFixed(1)}% larger`}</span>
      </div>}
      <div className="toolbar">
        <div className="toolbar-group">
          {(['light', 'dark', 'checker'] as PreviewBackground[]).map((value) => <button className="btn" type="button" aria-pressed={background === value} key={value} onClick={() => setBackground(value)}>{value[0].toUpperCase() + value.slice(1)} background</button>)}
        </div>
        <div className="toolbar-group">
          <button className="btn" type="button" onClick={() => downloadSvg(optimized)} disabled={!optimized}>Download SVG</button>
          <CopyButton text={optimized} label="Copy SVG" />
          <CopyButton text={optimized ? cssDataUri : ''} label="Copy CSS data URI" />
        </div>
      </div>
      <section className={`svg-preview svg-preview-${background}`} aria-label="SVG preview">
        {optimized ? <img src={dataUri(optimized)} alt="Optimized SVG preview" /> : <span className="muted">Preview appears when SVG markup is valid.</span>}
      </section>
      <p className="muted" style={{ margin: 0, fontSize: 12 }}>Optimization and preview run locally. Byte counts use UTF-8 encoded source; review output before replacing an original asset.</p>
    </div>
  );
}
