import { useMemo, useState } from 'react';
import CopyButton from './CopyButton';

type CurlRequest = { url: string; method: string; headers: Record<string, string>; body: string; auth?: [string, string] };
type OutputTab = 'fetch' | 'axios' | 'python';

function tokenize(command: string) {
  const tokens: string[] = [];
  let token = '';
  let quote: "'" | '"' | null = null;
  for (let index = 0; index < command.length; index += 1) {
    const char = command[index];
    if (quote === "'") {
      if (char === "'") quote = null;
      else token += char;
      continue;
    }
    if (quote === '"') {
      if (char === '"') quote = null;
      else if (char === '\\' && index + 1 < command.length) token += command[++index];
      else token += char;
      continue;
    }
    if (char === "'" || char === '"') { quote = char; continue; }
    if (char === '\\' && index + 1 < command.length) {
      if (command[index + 1] === '\n') { index += 1; continue; }
      token += command[++index];
      continue;
    }
    if (char === '$' && command[index + 1] === '(') throw new Error('Shell operators and command substitution are not supported. Paste only a plain cURL command.');
    if (';&|`<>'.includes(char)) throw new Error('Shell operators and command substitution are not supported. Paste only a plain cURL command.');
    if (/\s/.test(char)) {
      if (token) tokens.push(token);
      token = '';
    } else token += char;
  }
  if (quote) throw new Error('The cURL command has an unmatched quote.');
  if (token) tokens.push(token);
  return tokens;
}

function parseCurl(command: string): CurlRequest {
  const tokens = tokenize(command.trim());
  if (tokens[0]?.toLowerCase() === 'curl' || tokens[0]?.toLowerCase() === 'curl.exe') tokens.shift();
  const request: CurlRequest = { url: '', method: '', headers: {}, body: '' };
  const bodies: string[] = [];
  let explicitMethod = '';
  const takeValue = (index: number, flag: string) => {
    const value = tokens[index + 1];
    if (!value) throw new Error(`${flag} requires a value.`);
    return value;
  };
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (token === '-H' || token === '--header') {
      const header = takeValue(index, token);
      const separator = header.indexOf(':');
      if (separator <= 0) throw new Error(`Invalid header: ${header}`);
      const name = header.slice(0, separator).trim();
      const existing = Object.keys(request.headers).find((key) => key.toLowerCase() === name.toLowerCase());
      const value = header.slice(separator + 1).trim();
      request.headers[existing ?? name] = existing
        ? `${request.headers[existing]}${name.toLowerCase() === 'cookie' ? '; ' : ', '}${value}`
        : value;
      index += 1;
    } else if (token === '-X' || token === '--request') {
      explicitMethod = takeValue(index, token).toUpperCase();
      index += 1;
    } else if (['-d', '--data', '--data-raw', '--data-binary'].includes(token)) {
      const body = takeValue(index, token);
      if (body.startsWith('@')) throw new Error('File-based data (-d @file) is not supported. Paste the request body text instead.');
      bodies.push(body);
      index += 1;
    } else if (token === '-u' || token === '--user') {
      const credential = takeValue(index, token);
      const separator = credential.indexOf(':');
      request.auth = separator === -1
        ? [credential, '']
        : [credential.slice(0, separator), credential.slice(separator + 1)];
      index += 1;
    } else if (token === '--url') {
      request.url = takeValue(index, token);
      index += 1;
    } else if (['-L', '--location', '-s', '--silent', '-S', '--show-error', '--compressed', '--fail', '--fail-with-body', '-i', '--include'].includes(token)) {
      if (token === '-i' || token === '--include') request.method = 'GET';
    } else if (token.startsWith('-')) {
      throw new Error(`Unsupported cURL option: ${token}`);
    } else if (!request.url) {
      request.url = token;
    } else {
      throw new Error(`Unexpected argument: ${token}`);
    }
  }
  if (!request.url) throw new Error('A URL is required. Include it after curl or use --url.');
  if (!/^https?:\/\//i.test(request.url)) throw new Error('Only absolute HTTP or HTTPS URLs are supported.');
  request.method = explicitMethod || (bodies.length ? 'POST' : request.method || 'GET');
  request.body = bodies.join('&');
  if (request.auth && !Object.keys(request.headers).some((name) => name.toLowerCase() === 'authorization')) {
    const bytes = new TextEncoder().encode(`${request.auth[0]}:${request.auth[1]}`);
    let binary = '';
    bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
    request.headers.Authorization = `Basic ${btoa(binary)}`;
  }
  return request;
}

function renderSnippets(request: CurlRequest) {
  const headers = JSON.stringify(request.headers, null, 2);
  const body = request.body ? `,\n  body: ${JSON.stringify(request.body)}` : '';
  const fetch = `const response = await fetch(${JSON.stringify(request.url)}, {\n  method: ${JSON.stringify(request.method)},\n  headers: ${headers}${body}\n});\n\nconst data = await response.text();\nconsole.log(response.status, data);`;
  const axios = `import axios from 'axios';\n\nconst response = await axios({\n  method: ${JSON.stringify(request.method)},\n  url: ${JSON.stringify(request.url)},\n  headers: ${headers}${request.body ? `,\n  data: ${JSON.stringify(request.body)}` : ''}\n});\n\nconsole.log(response.status, response.data);`;
  const pythonHeaders = JSON.stringify(request.headers, null, 4).replace(/^/gm, '    ');
  const python = `import requests\n\nheaders = ${pythonHeaders}\nresponse = requests.request(\n    ${JSON.stringify(request.method)},\n    ${JSON.stringify(request.url)},\n    headers=headers${request.body ? `,\n    data=${JSON.stringify(request.body)}` : ''}\n)\nprint(response.status_code, response.text)`;
  return { fetch, axios, python };
}

export default function CurlToCode() {
  const [command, setCommand] = useState(`curl 'https://api.example.com/v1/users' \\\n  -H 'Accept: application/json' \\\n  -H 'Content-Type: application/json' \\\n  -X POST \\\n  -d '{"name":"Ada"}'`);
  const [active, setActive] = useState<OutputTab>('fetch');
  const parsed = useMemo(() => {
    try { return { request: parseCurl(command), error: '' }; }
    catch (error) { return { request: null, error: error instanceof Error ? error.message : 'Unable to parse the cURL command.' }; }
  }, [command]);
  const snippets = parsed.request ? renderSnippets(parsed.request) : null;

  return (
    <div className="panel tool-workspace" style={{ display: 'grid', gap: 14 }}>
      <label className="tool-field">cURL command
        <textarea className="editor code" rows={8} value={command} onChange={(event) => setCommand(event.target.value)} aria-label="cURL command input" spellCheck={false} />
      </label>
      {parsed.error && <p className="field-error" role="alert">{parsed.error}</p>}
      {parsed.request && <p className="muted" style={{ margin: 0, fontSize: 12 }}>Parsed {parsed.request.method} request to {parsed.request.url}. The command is parsed as text and is never executed.</p>}
      <div className="result-tabs" role="tablist" aria-label="Generated code type">
        {([['fetch', 'JavaScript fetch'], ['axios', 'Axios'], ['python', 'Python requests']] as [OutputTab, string][]).map(([key, label]) => (
          <button type="button" className={`result-tab ${active === key ? 'result-tab-active' : ''}`} role="tab" aria-selected={active === key} key={key} onClick={() => setActive(key)}>{label}</button>
        ))}
      </div>
      <label className="tool-field">Generated snippet
        <textarea className="editor code" rows={12} value={snippets?.[active] ?? ''} readOnly aria-label="Generated code output" spellCheck={false} />
      </label>
      <div className="toolbar"><CopyButton text={snippets?.[active] ?? ''} /></div>
    </div>
  );
}
