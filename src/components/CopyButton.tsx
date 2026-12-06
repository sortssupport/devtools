import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface Props {
  text: string;
  label?: string;
  onCopy?: () => void;
}

export default function CopyButton({ text, label = 'Copy', onCopy }: Props) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    onCopy?.();
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      className="btn"
      onClick={copy}
      disabled={!text}
      style={copied ? { color: 'var(--ok)', borderColor: 'var(--ok)' } : undefined}
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
      <span>{copied ? 'Copied' : label}</span>
    </button>
  );
}
