import { useMemo, useState } from 'react';
import cronstrue from 'cronstrue';
import { CronExpressionParser } from 'cron-parser';
import { track } from './analytics';

export default function CronGenerator() {
  const [minute,setMinute]=useState('*');
  const [hour,setHour]=useState('*');
  const [day,setDay]=useState('*');
  const [month,setMonth]=useState('*');
  const [week,setWeek]=useState('*');

  const result=useMemo(()=>{
    const expr=[minute,hour,day,month,week].join(' ');
    try {
      const text=cronstrue.toString(expr,{use24HourTimeFormat:true});
      const interval=CronExpressionParser.parse(expr);
      const runs=[];
      for(let i=0;i<10;i++) runs.push(interval.next().toDate());
      return {expr,text,runs,error:''};
    } catch(e:any) {
      return {expr,text:'',runs:[],error:e.message||'Invalid cron expression'};
    }
  },[minute,hour,day,month,week]);

  const selects=(label:string,value:string,set:(v:string)=>void,opts:string[])=> <label style={{display:'grid',gap:6}}>{label}<select value={value} onChange={e=>{set(e.target.value);track('tool_used',{tool:'cron_generator'})}} style={{padding:10,border:'1px solid var(--line)',borderRadius:8,background:'var(--panel)',color:'inherit'}}>{opts.map(o=><option key={o} value={o}>{o}</option>)}</select></label>;

  return <div className="panel" style={{padding:16}}>
    <div style={{display:'flex',gap:8,marginBottom:12,flexWrap:'wrap'}}><button onClick={()=>{setMinute('*/5');setHour('*');setDay('*');setMonth('*');setWeek('*')}}>Load Sample</button><button onClick={()=>{setMinute('*');setHour('*');setDay('*');setMonth('*');setWeek('*')}}>Clear</button></div>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(110px,1fr))',gap:10}}>
      {selects('Minute',minute,setMinute,['*','*/5','*/15','0','15','30','45'])}
      {selects('Hour',hour,setHour,['*','*/2','0','6','12','18'])}
      {selects('Day',day,setDay,['*','1','15','L'])}
      {selects('Month',month,setMonth,['*','1','6','12'])}
      {selects('Weekday',week,setWeek,['*','0','1','5','MON-FRI'])}
    </div>
    <div style={{marginTop:16,padding:14,border:'1px solid var(--line)',borderRadius:8}}>
      <div className="muted">Expression</div><b className="code" style={{fontSize:20}}>{result.expr}</b><p>{result.text}</p>
      {result.error&&<p style={{color:'#fb7185'}}>{result.error}</p>}
    </div>
    {result.runs.length>0&&<div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginTop:16}}>
      <section><h3>Local time</h3>{result.runs.map((d,i)=><div className="code" key={i}>{d.toLocaleString()}</div>)}</section>
      <section><h3>UTC</h3>{result.runs.map((d,i)=><div className="code" key={i}>{d.toUTCString()}</div>)}</section>
    </div>}
  </div>;
}
