import { useMemo, useState } from 'react';
import { Download, Braces } from 'lucide-react';
import CopyButton from './CopyButton';
import { track } from './analytics';

const sample={name:'ParserDevTools',local:true,tools:['JSON','JWT','Regex'],nested:{count:7}};

export default function JsonFormatter(){
 const [input,setInput]=useState(JSON.stringify(sample,null,2));
 const [indent,setIndent]=useState(2);
 const parsed=useMemo(()=>{try{return{value:JSON.stringify(JSON.parse(input),null,indent),error:''}}catch(e:any){const match=e.message.match(/position (\d+)/);return{value:'',error:e.message+(match?` • Character ${match[1]}`:'')}}},[input,indent]);
 const download=()=>{const blob=new Blob([parsed.value],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='formatted.json';a.click();URL.revokeObjectURL(a.href);track('download_file',{tool:'json_formatter'})};
 const min=()=>{try{setInput(JSON.stringify(JSON.parse(input)));track('tool_used',{tool:'json_formatter',action:'minify'})}catch{}};
 return <div className="panel" style={{padding:16}}>
  <div style={{display:'flex',gap:8,marginBottom:12,flexWrap:'wrap'}}>
   <button onClick={()=>{setInput(JSON.stringify(sample,null,indent));track('tool_used',{tool:'json_formatter',action:'sample'})}}><Braces size={16}/> Load Sample</button>
   <button onClick={()=>setInput('')}>Clear</button>
   {[2,4].map(n=><button key={n} onClick={()=>setIndent(n)} style={indent===n?{borderColor:'var(--accent)',color:'var(--accent)',background:'transparent'}:undefined}>{n} Spaces</button>)}
   <button onClick={min}>Minify</button>
   <CopyButton text={parsed.value} onCopy={()=>track('copy_output',{tool:'json_formatter'})}/>
   <button onClick={download} disabled={!parsed.value}><Download size={16}/> Download</button>
  </div>
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))',gap:12}}>
   <textarea className="code" value={input} onChange={e=>setInput(e.target.value)} spellCheck={false} style={{minHeight:420,width:'100%',maxWidth:'100%',resize:'vertical',padding:12,border:'1px solid var(--line)',borderRadius:8,background:'#090d14',color:'#d7e3f4'}}/>
   <div style={{minHeight:420,maxWidth:'100%',border:'1px solid var(--line)',borderRadius:8,padding:12,overflow:'auto',background:'#090d14'}}>{parsed.error?<p style={{color:'#fb7185'}}>{parsed.error}</p>:<pre className="code" style={{margin:0,color:'#86efac',maxWidth:'100%'}}>{parsed.value}</pre>}</div>
  </div>
 </div>;
}
