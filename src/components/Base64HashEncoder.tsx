import { useState } from 'react';
import CopyButton from './CopyButton';
import { track } from './analytics';

export default function Base64HashEncoder(){const [input,setInput]=useState('ParserDevTools');const [output,setOutput]=useState('');const [count,setCount]=useState(5);
 const b64=(encode:boolean,url=false)=>{try{if(encode){let s=btoa(unescape(encodeURIComponent(input)));if(url)s=s.replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');setOutput(s)}else{let s=url?input.replace(/-/g,'+').replace(/_/g,'/'):input;setOutput(decodeURIComponent(Array.from(atob(s)).map(c=>'%'+c.charCodeAt(0).toString(16).padStart(2,'0')).join('')))}track('tool_used',{tool:'base64_hash'})}catch{setOutput('Invalid input')}}
;
 const hash=async(algo:'SHA-256'|'SHA-512')=>{const data=new TextEncoder().encode(input);const bytes=await crypto.subtle.digest(algo,data);setOutput([...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join(''));track('tool_used',{tool:'base64_hash',action:algo})}
;
 const uuid=()=>{setOutput(Array.from({length:count},()=>crypto.randomUUID()).join('\n'));track('tool_used',{tool:'base64_hash',action:'uuid'})}
;
 const url=(encode:boolean)=>{setOutput(encode?encodeURIComponent(input):decodeURIComponent(input));track('tool_used',{tool:'base64_hash',action:'url'})}
;
 return <div className="panel" style={{padding:16}}>
  <div style={{display:'flex',gap:8,marginBottom:12,flexWrap:'wrap'}}><button onClick={()=>setInput('ParserDevTools')}>Load Sample</button><button onClick={()=>{setInput('');setOutput('')}}>Clear</button></div>
  <textarea value={input} onChange={e=>setInput(e.target.value)} style={{width:'100%',maxWidth:'100%',minHeight:130,padding:12,border:'1px solid var(--line)',borderRadius:8,background:'#090d14',color:'#e5e7eb'}}/>
  <div style={{display:'flex',gap:8,flexWrap:'wrap',margin:'12px 0'}}><button onClick={()=>b64(true)}>Base64 Encode</button><button onClick={()=>b64(false)}>Base64 Decode</button><button onClick={()=>b64(true,true)}>Base64URL Encode</button><button onClick={()=>b64(false,true)}>Base64URL Decode</button><button onClick={()=>url(true)}>URL Encode</button><button onClick={()=>url(false)}>URL Decode</button><button onClick={()=>hash('SHA-256')}>SHA-256</button><button onClick={()=>hash('SHA-512')}>SHA-512</button><input type="number" min="1" max="100" value={count} onChange={e=>setCount(Number(e.target.value))} style={{width:70}}/><button onClick={uuid}>UUID v4 Bulk</button></div>
  <h3>Output <CopyButton text={output} onCopy={()=>track('copy_output',{tool:'base64_hash'})}/></h3>
  <textarea readOnly value={output} className="code" style={{width:'100%',maxWidth:'100%',minHeight:160,padding:12,border:'1px solid var(--line)',borderRadius:8,background:'#090d14',color:'#86efac'}}/>
 </div>
}
