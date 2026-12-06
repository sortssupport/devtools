import { useMemo, useState } from 'react';
import { track } from './analytics';

export default function RegexTester() {
  const [pattern,setPattern]=useState('[\\w.-]+@[\\w.-]+\\.[A-Za-z]{2,}');
  const [text,setText]=useState('Contact ada@parserdevtools.com or help@parserdevtools.com');
  const [flags,setFlags]=useState('gi');
  const presets=[
    ['Email','[\\w.-]+@[\\w.-]+\\.[A-Za-z]{2,}','gi'],
    ['Indian PAN','[A-Z]{5}[0-9]{4}[A-Z]','gi'],
    ['Aadhaar','\\b[2-9]{1}[0-9]{11}\\b','g'],
    ['URL','https?:\\/\\/[\\w.-]+(?:\\/[\\w.-]*)*','gi'],
    ['ISO Date','\\b\\d{4}-\\d{2}-\\d{2}\\b','g']
  ] as const;

  const result=useMemo(()=>{
    try {
      const re=new RegExp(pattern,flags);
      const matchRegex=new RegExp(pattern,flags.includes('g')?flags:flags+'g');
      const matches=[...text.matchAll(matchRegex)].map(m=>({match:m[0],index:m.index||0,groups:m.slice(1)}));
      const highlighted=text.replace(re,(m)=>`<mark>${m}</mark>`);
      return {matches,error:'',highlighted};
    } catch(e:any) { return {matches:[],error:e.message,highlighted:text}; }
  },[pattern,text,flags]);

  return <div className="panel" style={{padding:16}}>
    <div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:12}}>
      <button onClick={()=>{setPattern('[\\w.-]+@[\\w.-]+\\.[A-Za-z]{2,}');setText('Contact ada@parserdevtools.com or help@parserdevtools.com');setFlags('gi')}}>Load Sample</button>
      <button onClick={()=>{setPattern('');setText('')}}>Clear</button>
    </div>
    <div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:12}}>
      {presets.map(([name,presetPattern,presetFlags])=> <button key={name} onClick={()=>{setPattern(presetPattern);setFlags(presetFlags);track('tool_used',{tool:'regex_tester',action:name})}}>{name}</button>)}
      {['g','i','m','s'].map(flag=> <label key={flag}><input type="checkbox" checked={flags.includes(flag)} onChange={e=>setFlags(e.target.checked?flags+flag:[...flags].filter(x=>x!==flag).join(''))}/> {flag}</label>)}
    </div>
    <input className="code" value={pattern} onChange={e=>setPattern(e.target.value)} style={{width:'100%',padding:10,marginBottom:10,border:'1px solid var(--line)',borderRadius:8,background:'#090d14',color:'#e5e7eb'}}/>
    <textarea value={text} onChange={e=>setText(e.target.value)} style={{width:'100%',minHeight:180,padding:12,border:'1px solid var(--line)',borderRadius:8,background:'#090d14',color:'#e5e7eb'}}/>
    {result.error?<p style={{color:'#fb7185'}}>{result.error}</p>:<>
      <h3>Matches: {result.matches.length}</h3>
      <div className="panel" style={{padding:12}} dangerouslySetInnerHTML={{__html:result.highlighted.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/&lt;mark&gt;/g,'<mark>').replace(/&lt;\/mark&gt;/g,'</mark>')}}/>
      <pre>{JSON.stringify(result.matches,null,2)}</pre>
    </>}
  </div>;
}
