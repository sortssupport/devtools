import { useMemo, useState } from 'react';
import CopyButton from './CopyButton';

type Permission = { read: boolean; write: boolean; execute: boolean };
type Permissions = [Permission, Permission, Permission];
const labels = ['Owner', 'Group', 'Public'] as const;
const positions = ['read', 'write', 'execute'] as const;

function parseOctal(value: string): Permissions | null {
  const normalized = value.trim().replace(/^0/, '');
  if (!/^[0-7]{3}$/.test(normalized)) return null;
  return [...normalized].map((digit) => {
    const bits = Number(digit);
    return { read: Boolean(bits & 4), write: Boolean(bits & 2), execute: Boolean(bits & 1) };
  }) as Permissions;
}

function toOctal(permissions: Permissions) {
  return permissions.map((permission) => Number(permission.read) * 4 + Number(permission.write) * 2 + Number(permission.execute)).join('');
}

function toSymbolic(permissions: Permissions) {
  return `-${permissions.map((permission) =>
    `${permission.read ? 'r' : '-'}${permission.write ? 'w' : '-'}${permission.execute ? 'x' : '-'}`,
  ).join('')}`;
}

function shellQuote(value: string) {
  return `'${value.replace(/'/g, "'\\''")}'`;
}

export default function ChmodCalculator() {
  const [permissions, setPermissions] = useState<Permissions>(() => parseOctal('755')!);
  const [octalDraft, setOctalDraft] = useState('755');
  const [target, setTarget] = useState('file');
  const symbolic = useMemo(() => toSymbolic(permissions), [permissions]);
  const command = `chmod ${toOctal(permissions)} -- ${shellQuote(target || 'file')}`;

  const updateOctal = (value: string) => {
    setOctalDraft(value);
    const parsed = parseOctal(value);
    if (parsed) setPermissions(parsed);
  };

  const toggle = (groupIndex: number, position: keyof Permission) => {
    const next = permissions.map((group, index) => index === groupIndex ? { ...group, [position]: !group[position] } : group) as Permissions;
    setPermissions(next);
    setOctalDraft(toOctal(next));
  };

  return (
    <div className="panel tool-workspace" style={{ display: 'grid', gap: 16 }}>
      <div className="chmod-top-row">
        <label className="tool-field">Octal permission
          <input className="field-input code" value={octalDraft} onChange={(event) => updateOctal(event.target.value)} aria-label="Octal permission" inputMode="numeric" />
        </label>
        <div className="tool-field">Symbolic notation
          <output className="field-input code" aria-label="Symbolic permission">{symbolic}</output>
        </div>
      </div>
      {octalDraft && !parseOctal(octalDraft) && <p className="field-error" role="alert">Enter exactly three octal digits from 0 to 7, such as 755 or 644.</p>}
      <div className="chmod-matrix" role="group" aria-label="Linux file permissions">
        <div className="chmod-matrix-row chmod-matrix-heading"><span>Identity</span>{positions.map((position) => <span key={position}>{position[0].toUpperCase() + position.slice(1)}</span>)}</div>
        {labels.map((label, groupIndex) => (
          <div className="chmod-matrix-row" key={label}>
            <strong>{label}</strong>
            {positions.map((position) => (
              <label className="chmod-checkbox" key={position}>
                <input type="checkbox" checked={permissions[groupIndex][position]} onChange={() => toggle(groupIndex, position)} aria-label={`${label} ${position}`} />
                <span className="sr-only">{label} {position}</span>
              </label>
            ))}
          </div>
        ))}
      </div>
      <label className="tool-field">File or directory
        <input className="field-input code" value={target} onChange={(event) => setTarget(event.target.value)} aria-label="Target path" placeholder="file or directory" />
      </label>
      <label className="tool-field">Command
        <textarea className="editor code" rows={2} value={command} readOnly aria-label="Generated chmod command" />
      </label>
      <div className="toolbar"><CopyButton text={command} /></div>
      <p className="muted" style={{ margin: 0, fontSize: 12 }}>Permission changes affect access. Review the target path and use least privilege before running a command.</p>
    </div>
  );
}
