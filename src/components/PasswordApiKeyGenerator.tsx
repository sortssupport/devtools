import { useMemo, useState } from 'react';
import CopyButton from './CopyButton';

type GeneratorMode = 'password' | 'hex' | 'jwt' | 'env';
type CharacterGroups = { lower: boolean; upper: boolean; digits: boolean; symbols: boolean };
const alphabets: Record<keyof CharacterGroups, string> = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{}:,.?',
};

function secureIndex(max: number) {
  if (!globalThis.crypto?.getRandomValues) throw new Error('Secure browser randomness is unavailable. Use a modern browser over HTTPS.');
  const range = 0x1_0000_0000;
  const limit = range - (range % max);
  const value = new Uint32Array(1);
  do { crypto.getRandomValues(value); } while (value[0] >= limit);
  return value[0] % max;
}

function randomBytes(length: number) {
  if (!globalThis.crypto?.getRandomValues) throw new Error('Secure browser randomness is unavailable. Use a modern browser over HTTPS.');
  return crypto.getRandomValues(new Uint8Array(length));
}

function bytesToHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function bytesToBase64Url(bytes: Uint8Array) {
  let binary = '';
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function securePassword(length: number, groups: CharacterGroups) {
  const selected = (Object.keys(groups) as (keyof CharacterGroups)[]).filter((key) => groups[key]);
  if (!selected.length) throw new Error('Choose at least one character group.');
  const pool = selected.map((key) => alphabets[key]).join('');
  const characters = selected.map((key) => alphabets[key][secureIndex(alphabets[key].length)]);
  while (characters.length < length) characters.push(pool[secureIndex(pool.length)]);
  for (let index = characters.length - 1; index > 0; index -= 1) {
    const swap = secureIndex(index + 1);
    [characters[index], characters[swap]] = [characters[swap], characters[index]];
  }
  return { value: characters.join(''), poolSize: pool.length };
}

export default function PasswordApiKeyGenerator() {
  const [mode, setMode] = useState<GeneratorMode>('password');
  const [length, setLength] = useState(24);
  const [groups, setGroups] = useState<CharacterGroups>({ lower: true, upper: true, digits: true, symbols: true });
  const [output, setOutput] = useState('');
  const [entropy, setEntropy] = useState(0);
  const [error, setError] = useState('');

  const strength = useMemo(() => entropy >= 128 ? 'Excellent' : entropy >= 80 ? 'Strong' : entropy >= 50 ? 'Moderate' : 'Low', [entropy]);

  const generate = () => {
    try {
      let generated = '';
      let bits = 0;
      if (mode === 'password') {
        const result = securePassword(Math.min(128, Math.max(8, length)), groups);
        generated = result.value;
        bits = Math.floor(Math.min(128, Math.max(8, length)) * Math.log2(result.poolSize));
      } else if (mode === 'hex') {
        generated = bytesToHex(randomBytes(32));
        bits = 256;
      } else if (mode === 'jwt') {
        generated = bytesToBase64Url(randomBytes(32));
        bits = 256;
      } else {
        generated = [
          `API_KEY=${bytesToHex(randomBytes(32))}`,
          `JWT_SECRET=${bytesToBase64Url(randomBytes(32))}`,
          `WEBHOOK_SECRET=${bytesToHex(randomBytes(32))}`,
        ].join('\n');
        bits = 256;
      }
      setOutput(generated);
      setEntropy(bits);
      setError('');
    } catch (cause) {
      setOutput('');
      setEntropy(0);
      setError(cause instanceof Error ? cause.message : 'Unable to generate secure random data.');
    }
  };

  return (
    <div className="panel tool-workspace" style={{ display: 'grid', gap: 16 }}>
      <div className="tool-settings-grid api-key-controls">
        <label className="tool-field">Generator
          <select className="field-input" value={mode} onChange={(event) => setMode(event.target.value as GeneratorMode)} aria-label="Secret type">
            <option value="password">Secure password</option><option value="hex">256-bit hex secret</option><option value="jwt">JWT signing key (base64url)</option><option value="env">.env key-value set</option>
          </select>
        </label>
        {mode === 'password' && <label className="tool-field">Password length
          <input className="field-input" type="number" min={8} max={128} value={length} onChange={(event) => setLength(Number(event.target.value))} aria-label="Password length" />
        </label>}
      </div>
      {mode === 'password' && <div className="tool-options" aria-label="Password character groups">
        {(Object.keys(alphabets) as (keyof CharacterGroups)[]).map((key) => (
          <label key={key}><input type="checkbox" checked={groups[key]} onChange={(event) => setGroups((current) => ({ ...current, [key]: event.target.checked }))} /> {key[0].toUpperCase() + key.slice(1)}</label>
        ))}
      </div>}
      <button className="btn btn-primary" type="button" onClick={generate}>Generate securely</button>
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="entropy-meter" aria-live="polite">
        <div className="tool-label-row"><strong>Estimated entropy</strong><span>{entropy} bits · {strength}</span></div>
        <div className="entropy-track"><span style={{ width: `${Math.min(100, entropy / 2.56)}%` }} /></div>
      </div>
      <label className="tool-field">Generated value
        <textarea className="editor code" rows={mode === 'env' ? 5 : 3} value={output} readOnly aria-label="Generated secret" spellCheck={false} />
      </label>
      <div className="toolbar"><CopyButton text={output} /></div>
      <p className="muted" style={{ margin: 0, fontSize: 12 }}>Random values use the browser Web Crypto API. Secrets are generated locally; do not share screenshots or clipboard contents.</p>
    </div>
  );
}
