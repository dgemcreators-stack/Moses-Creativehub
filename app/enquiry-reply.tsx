"use client";
import {useState} from 'react';
import {db} from '../lib/db';
export default function EnquiryReply({id,details}:{id:string;details:unknown}){
 const [message,M]=useState<string|null>(null),[status,S]=useState(''),[busy,B]=useState(false);
 async function send(){
 if(!db||!reply.trim()||busy)return;B(true);S('Sending…');
 try{const {data}=await db.auth.getSession();if(!data.session)throw Error('Sign in again.');
 const res=await fetch('/api/enquiry/reply',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+data.session.access_token},body:JSON.stringify({id,message:reply})});
 const result=await res.json();if(!res.ok)throw Error(result.error||'Could not send.');S('Email reply accepted by the email provider.');
 }catch(e){S(e instanceof Error?e.message:'Could not send.')}finally{B(false)}
 }
 const fields=details&&typeof details==='object'?details as Record<string,unknown>:{};
 const get=(k:string)=>typeof fields[k]==='string'?fields[k] as string:'';
 const raw=get('WhatsApp number')||get('Phone number');
 let phone=raw.replace(/[^0-9]/g,'').replace(/^00/,'');
 if(/^0[789]\d{9}$/.test(phone))phone='234'+phone.slice(1);
 const valid=/^[1-9]\d{7,14}$/.test(phone);
 const name=get('Full name')||'there';
 const draft=`Hello ${name}, thank you for your enquiry to Moses Creativehub about ${get('Service required')||'your design project'}. I have received your request and would love to discuss the details with you.`;
 const reply=message??draft;
 const wa=valid?'https://wa.me/'+phone+'?text='+encodeURIComponent(reply):'';
 return <article className="case-section"><h3>Enquiry from {name}</h3><dl>{Object.entries(fields).filter(([k,v])=>typeof v==='string'&&v.trim()).map(([k,v])=><div key={k} style={{marginBottom:12}}><dt><strong>{k==='Phone number'?'WhatsApp number':k}</strong></dt><dd style={{marginLeft:0,whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{String(v)}</dd></div>)}</dl>
 {wa?<a className="dark" href={wa} target="_blank" rel="noopener noreferrer">Reply on WhatsApp ↗</a>:<p>No valid WhatsApp number available.</p>}
 <form className="form" onSubmit={e=>{e.preventDefault();void send()}}><label>Reply message<textarea maxLength={10000} value={reply} onChange={e=>M(e.target.value)} /></label><button type="button" onClick={()=>M(draft)}>Reset reply message</button><button className="dark" disabled={busy||!reply.trim()}>{busy?'Sending…':'Send email reply'}</button></form>{status&&<p role="status">{status}</p>}</article>
}
