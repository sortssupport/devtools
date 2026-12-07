import { useState } from 'react';
import CopyButton from './CopyButton';

type RGB = [number, number, number];
type ColorFormat = 'hex' | 'rgb' | 'hsl' | 'oklch';

const formats: { key: ColorFormat; label: string }[] = [
  { key: 'hex', label: 'HEX' },
  { key: 'rgb', label: 'RGB' },
  { key: 'hsl', label: 'HSL' },
  { key: 'oklch', label: 'OKLCH' },
];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function parseHex(value: string): RGB | null {
  const hex = value.trim().replace(/^#/, '');
  const full = hex.length === 3 ? [...hex].map((part) => part + part).join('') : hex;
  if (!/^[\da-f]{6}$/i.test(full)) return null;
  return [0, 2, 4].map((offset) => parseInt(full.slice(offset, offset + 2), 16)) as RGB;
}

function parseTriplet(value: string, format: 'rgb' | 'hsl'): RGB | null {
  const body = value.trim().replace(new RegExp(`^${format}a?\\(|\\)$`, 'gi'), '');
  const parts = body.split(/[\s,/]+/).filter(Boolean);
  if (parts.length !== 3) return null;
  const numbers = parts.map((part) => Number.parseFloat(part));
  if (!numbers.every(Number.isFinite)) return null;
  if (format === 'rgb') {
    const rgb = numbers.map((number, index) => parts[index].endsWith('%') ? number * 2.55 : number);
    if (rgb.some((number) => number < 0 || number > 255)) return null;
    return rgb.map(Math.round) as RGB;
  }
  const hue = ((numbers[0] % 360) + 360) % 360;
  const saturation = parts[1].endsWith('%') ? numbers[1] / 100 : numbers[1];
  const lightness = parts[2].endsWith('%') ? numbers[2] / 100 : numbers[2];
  if (saturation < 0 || saturation > 1 || lightness < 0 || lightness > 1) return null;
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const segment = hue / 60;
  const x = chroma * (1 - Math.abs((segment % 2) - 1));
  const [red, green, blue] = segment < 1 ? [chroma, x, 0]
    : segment < 2 ? [x, chroma, 0]
      : segment < 3 ? [0, chroma, x]
        : segment < 4 ? [0, x, chroma]
          : segment < 5 ? [x, 0, chroma] : [chroma, 0, x];
  const match = lightness - chroma / 2;
  return [red, green, blue].map((channel) => Math.round((channel + match) * 255)) as RGB;
}

function rgbToOklch([red, green, blue]: RGB) {
  const linear = [red, green, blue].map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const l = 0.4122214708 * linear[0] + 0.5363325363 * linear[1] + 0.0514459929 * linear[2];
  const m = 0.2119034982 * linear[0] + 0.6806995451 * linear[1] + 0.1073969566 * linear[2];
  const s = 0.0883024619 * linear[0] + 0.2817188376 * linear[1] + 0.6299787005 * linear[2];
  const lRoot = Math.cbrt(l);
  const mRoot = Math.cbrt(m);
  const sRoot = Math.cbrt(s);
  const lightness = 0.2104542553 * lRoot + 0.793617785 * mRoot - 0.0040720468 * sRoot;
  const a = 1.9779984951 * lRoot - 2.428592205 * mRoot + 0.4505937099 * sRoot;
  const b = 0.0259040371 * lRoot + 0.7827717662 * mRoot - 0.808675766 * sRoot;
  const chroma = Math.sqrt(a * a + b * b);
  const hue = (Math.atan2(b, a) * 180 / Math.PI + 360) % 360;
  return [lightness, chroma, hue] as const;
}

function oklchToRgb(lightness: number, chroma: number, hue: number): RGB {
  const radians = hue * Math.PI / 180;
  const a = chroma * Math.cos(radians);
  const b = chroma * Math.sin(radians);
  const lRoot = lightness + 0.3963377774 * a + 0.2158037573 * b;
  const mRoot = lightness - 0.1055613458 * a - 0.0638541728 * b;
  const sRoot = lightness - 0.0894841775 * a - 1.291485548 * b;
  const l = lRoot ** 3;
  const m = mRoot ** 3;
  const s = sRoot ** 3;
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return linear.map((channel) => {
    const bounded = clamp(channel, 0, 1);
    const srgb = bounded <= 0.0031308 ? bounded * 12.92 : 1.055 * bounded ** (1 / 2.4) - 0.055;
    return Math.round(srgb * 255);
  }) as RGB;
}

function parseOklch(value: string): RGB | null {
  const body = value.trim().replace(/^oklch\(|\)$/gi, '');
  const parts = body.split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3) return null;
  const lightness = Number.parseFloat(parts[0]) / (parts[0].endsWith('%') ? 100 : 1);
  const chroma = Number.parseFloat(parts[1]);
  const hue = Number.parseFloat(parts[2].replace(/deg$/i, ''));
  if (![lightness, chroma, hue].every(Number.isFinite) || lightness < 0 || lightness > 1 || chroma < 0 || chroma > 1) return null;
  return oklchToRgb(lightness, chroma, hue);
}

function parseColor(value: string, format: ColorFormat): RGB | null {
  if (format === 'hex') return parseHex(value);
  if (format === 'rgb' || format === 'hsl') return parseTriplet(value, format);
  return parseOklch(value);
}

function formatColor(rgb: RGB, format: ColorFormat) {
  if (format === 'hex') return `#${rgb.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
  if (format === 'rgb') return `rgb(${rgb.join(', ')})`;
  if (format === 'hsl') {
    const [red, green, blue] = rgb.map((channel) => channel / 255);
    const max = Math.max(red, green, blue);
    const min = Math.min(red, green, blue);
    const delta = max - min;
    let hue = 0;
    if (delta) {
      if (max === red) hue = ((green - blue) / delta) % 6;
      else if (max === green) hue = (blue - red) / delta + 2;
      else hue = (red - green) / delta + 4;
      hue = (hue * 60 + 360) % 360;
    }
    const lightness = (max + min) / 2;
    const saturation = delta ? delta / (1 - Math.abs(2 * lightness - 1)) : 0;
    return `hsl(${Math.round(hue)} ${Math.round(saturation * 100)}% ${Math.round(lightness * 100)}%)`;
  }
  const [lightness, chroma, hue] = rgbToOklch(rgb);
  return `oklch(${(lightness * 100).toFixed(1)}% ${chroma.toFixed(3)} ${hue.toFixed(1)})`;
}

function luminance(rgb: RGB) {
  const channels = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(foreground: RGB, background: RGB) {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

export default function ColorConverterContrast() {
  const [color, setColor] = useState<RGB>([79, 70, 229]);
  const [drafts, setDrafts] = useState<Partial<Record<ColorFormat, string>>>({});
  const [foreground, setForeground] = useState('#18181B');
  const [background, setBackground] = useState('#FFFFFF');
  const [contrastError, setContrastError] = useState('');
  const hex = formatColor(color, 'hex');
  const foregroundRgb = parseHex(foreground);
  const backgroundRgb = parseHex(background);
  const ratio = foregroundRgb && backgroundRgb ? contrastRatio(foregroundRgb, backgroundRgb) : null;

  const updateFormat = (format: ColorFormat, value: string) => {
    setDrafts((current) => ({ ...current, [format]: value }));
    const parsed = parseColor(value, format);
    if (parsed) setColor(parsed);
  };

  const updateContrastColor = (setValue: (value: string) => void, value: string) => {
    const parsed = parseHex(value);
    if (parsed) {
      setValue(formatColor(parsed, 'hex'));
      setContrastError('');
    } else {
      setValue(value);
      setContrastError('Enter a valid 3- or 6-digit HEX color.');
    }
  };

  const status = (threshold: number) => ratio === null ? 'Invalid color' : ratio >= threshold ? 'Pass' : 'Fail';

  return (
    <div className="panel tool-workspace" style={{ display: 'grid', gap: 18 }}>
      <section>
        <h2 className="tool-section-title">Color format converter</h2>
        <div className="color-picker-row">
          <label className="tool-field">Live color picker
            <input type="color" value={hex} onChange={(event) => { setColor(parseHex(event.target.value) ?? color); setDrafts({}); }} aria-label="Color picker" />
          </label>
          <span className="color-preview-swatch" style={{ backgroundColor: hex }} aria-label={`Current color ${hex}`} />
        </div>
        <div className="color-format-grid">
          {formats.map(({ key, label }) => {
            const value = drafts[key] ?? formatColor(color, key);
            return (
              <label className="tool-field" key={key}>{label}
                <div className="color-format-input">
                  <input
                    className="field-input code"
                    value={value}
                    onChange={(event) => updateFormat(key, event.target.value)}
                    onBlur={() => setDrafts((current) => { const next = { ...current }; delete next[key]; return next; })}
                    aria-label={`${label} color`}
                    aria-invalid={Boolean(drafts[key] && !parseColor(drafts[key], key))}
                  />
                  <CopyButton text={formatColor(color, key)} label="Copy" />
                </div>
              </label>
            );
          })}
        </div>
        <p className="muted" style={{ margin: '10px 0 0', fontSize: 12 }}>Edit any format to update the others. OKLCH values outside the sRGB gamut are clipped to the nearest displayable channel.</p>
      </section>

      <section className="contrast-checker">
        <h2 className="tool-section-title">WCAG 2.1 contrast checker</h2>
        <div className="contrast-colors">
          {[{ name: 'Foreground', value: foreground, setValue: setForeground }, { name: 'Background', value: background, setValue: setBackground }].map((item) => (
            <label className="tool-field" key={item.name}>{item.name} color
              <div className="color-format-input">
                <input type="color" value={parseHex(item.value) ? formatColor(parseHex(item.value)!, 'hex') : '#000000'} onChange={(event) => { item.setValue(event.target.value.toUpperCase()); setContrastError(''); }} aria-label={`${item.name} color picker`} />
                <input className="field-input code" value={item.value} onChange={(event) => updateContrastColor(item.setValue, event.target.value)} aria-label={`${item.name} HEX`} aria-invalid={!parseHex(item.value)} />
              </div>
            </label>
          ))}
        </div>
        {contrastError && <p className="field-error" role="alert">{contrastError}</p>}
        <div className="contrast-preview" style={{ color: foregroundRgb ? formatColor(foregroundRgb, 'hex') : '#000000', backgroundColor: backgroundRgb ? formatColor(backgroundRgb, 'hex') : '#ffffff' }}>
          Aa — Sample text preview
        </div>
        <div className="contrast-results" aria-live="polite">
          <strong>{ratio === null ? '—' : `${ratio.toFixed(2)}:1`}</strong>
          {[
            ['Normal text AA', 4.5],
            ['Normal text AAA', 7],
            ['Large text AA', 3],
            ['Large text AAA', 4.5],
          ].map(([label, threshold]) => (
            <span className={`badge ${ratio !== null && ratio >= Number(threshold) ? 'contrast-pass' : 'contrast-fail'}`} key={label as string}>
              {label as string}: {status(Number(threshold))}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
