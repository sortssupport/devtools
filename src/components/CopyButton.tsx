import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface Props { text:string; label?:string; onCopy?:()=>void }
export default function CopyButton({text,label='Copy',onCopy}:Props){
 const [copied,setCopied]=useState(false);
 const copy=async()=>{if(!text)return;await navigator.clipboard.writeText(text);setCopied(true);onCopy?.();setTimeout(()=>setCopied(false),2000)};
 return <button type="button" onClick={copy} disabled={!text} style={{display:'inline-flex',alignItems:'center',gap:6,color:copied?'#86efac':'inherit'}}>{copied?<Check size={16}/>:<Copy size={16}/>} {copied?'Copied!':label}</button>;
}
