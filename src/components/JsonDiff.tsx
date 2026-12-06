import { useMemo, useState } from 'react';
import { diffJson } from 'diff';
import { track } from './analytics';

export default function JsonDiff(){
 const [a,setA]=useState('{\n  "name":"Parser",\n  "version":1\n}');
 const [b,setB]=useState('{\n  "name":"ParserDevTools",\n  "version":2\n}');
 const [normalize,setNormalize]=useState(true);
 const parts=useMemo(()=>{try{let x=JSON.parse(a),y=JSON.parse(b);if(normalize){const sort=(v:any):any=>Array.isArray(v)?v.map(sort):v&&typeof v==='object'?Object.keys(v).sort().reduce((o,k)=>(o[k]=sort(v[k]),o),{} as any):v;x=sort(x);y=sort(y)}return diffJson(JSON.stringify(x),JSON.stringify(y))}catch{return null}},[a,b,normalize]);
 return <div className="panel" style={{padding:16}}>
  <div style={{display:'flex',gap:8,marginBottom:12,flexWrap:'wrap'}}><button onClick={()=>{setA('{\n  "name":"Parser",\n  "version":1\n}');setB('{\n  "name":"ParserDevTools",\n  "version":2\n}')}}>Load Sample</button><button onClick={()=>{setA('');setB('')}}>Clear</button></div>
  <label style={{display:'flex',gap:8,marginBottom:12}}><input type="checkbox" checked={normalize} onChange={e=>{setNormalize(e.target.checked);track('tool_used',{tool:'json_diff'})}}/> Normalize key order</label>
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))',gap:12}}><textarea className="code" value={a} onChange={e=>setA(e.target.value)} style={{width:'100%',maxWidth:'100%',minHeight:250,padding:12,background:'#090d14',color:'#e5e7eb',border:'1px solid var(--line)',borderRadius:8}}/><textarea className="code" value={b} onChange={e=>setB(e.target.value)} style={{width:'100%',maxWidth:'100%',minHeight:250,padding:12,background:'#090d14',color:'#e5e7eb',border:'1px solid var(--line)',borderRadius:8}}/></div>
  {parts?<pre style={{padding:12,maxWidth:'100%',overflow:'auto'}}>{parts.map((p,i)=><span key={i} style={{color:p.added?'#86efac':p.removed?'#fb7185':'inherit',background:p.added?'#14532d55':p.removed?'#7f1d1d55':'transparent'}}>{p.value}</span>)}</pre>:<p style={{color:'#fb7185'}}>Both inputs must contain valid JSON.</p>}
 </div>;
}
