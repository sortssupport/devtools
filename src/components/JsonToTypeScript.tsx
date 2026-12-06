import { useMemo, useState } from 'react';
import { Copy } from 'lucide-react';
import { track } from './analytics';

function infer(value: any, name = 'Root'): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return value.length ? `${infer(value[0], 'Item')}[]` : 'unknown[]';
  if (typeof value === 'object') {
    const fields = Object.entries(value).map(([key, val]) => {
      const safeKey = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? key : `"${key}"`;
      return `  ${safeKey}: ${infer(val, key[0]?.toUpperCase() + key.slice(1))};`;
    }).join('\n');
    return `interface ${name} {\n${fields}\n}`;
  }
  return typeof value === 'number' ? 'number' : typeof value === 'boolean' ? 'boolean' : 'string';
}

export default function JsonToTypeScript() {
  const [input,setInput] = useState('{"id":1,"name":"Ada","roles":["admin"],"active":true}');
  const [table,setTable] = useState('users');
  const out = useMemo(() => {
    try {
      const v=JSON.parse(input); const ts=infer(v,'Root'); const obj=Array.isArray(v)?v[0]:v;
      const sql=obj&&typeof obj==='object' ? `CREATE TABLE ${table.replace(/[^a-zA-Z0-9_]/g,'_')} (\n${Object.entries(obj).map(([k,v]) => `  ${k.replace(/[^a-zA-Z0-9_]/g,'_')} ${typeof v==='number'?'INTEGER':typeof v==='boolean'?'BOOLEAN':Array.isArray(v)||typeof v==='object'?'TEXT':'VARCHAR(255)'}`).join(',\n')}\n);` : 'SELECT * FROM '+table+';';
      return {ts,sql,error:''};
    } catch(e:any) { return {ts:'',sql:'',error:e.message}; }
  },[input,table]);
  const copy=async(t:string)=>{await navigator.clipboard.writeText(t);track('copy_output',{tool:'json_to_typescript'})};
  return <div className="panel" style={{padding:16}}>
    <input value={table} onChange={e=>setTable(e.target.value)} style={{marginBottom:12,padding:8,border:'1px solid var(--line)',borderRadius:8,background:'var(--panel)',color:'inherit'}}/>
    <textarea className="code" value={input} onChange={e=>setInput(e.target.value)} style={{width:'100%',minHeight:180,padding:12,background:'#090d14',color:'#e5e7eb',border:'1px solid var(--line)',borderRadius:8}}/>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginTop:12}}>{out.error?<p style={{color:'#fb7185'}}>{out.error}</p>:<><section><h3>TypeScript <button onClick={()=>copy(out.ts)}><Copy size={14}/></button></h3><pre className="code">{out.ts}</pre></section><section><h3>SQL <button onClick={()=>copy(out.sql)}><Copy size={14}/></button></h3><pre className="code">{out.sql}</pre></section></>}</div>
  </div>;
}
