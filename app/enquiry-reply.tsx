"use client";
import {useState} from 'react';
export default function EnquiryReply({id,details}:{id:string;details:unknown}){
 const [message,M]=useState<string|null>(null);
 const fields=details&&typeof details==='object'?details as Record<string,unknown>:{};
 const get=(k:string)=>typeof fields[k]==='string'?(fields[k] as string).trim():'';
 const email=get('Email address')||get('Email')||get('Email Address');
 const validEmail=/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email);
 const raw=get('WhatsApp number')||get('Phone number');
 let phone=raw.replace(/[^0-9]/g,'').replace(/^00/,'');
 if(/^0[789]\d{9}$/.test(phone))phone='234'+phone.slice(1);
 const valid=/^[1-9]\d{7,14}$/.test(phone);
 const name=get('Full name')||'there';
 const draft=`Hello ${name}, thank you for your enquiry to Moses Creativehub about ${get('Service required')||'your design project'}. I have received your request and would love to discuss the details with you.`;
 const reply=message??draft;
 const wa=valid?'https://wa.me/'+phone+'?text='+encodeURIComponent(reply):'';
 const gmail=validEmail?'mailto:'+encodeURIComponent(email)+'?subject='+encodeURIComponent('Re: Your design enquiry — Moses Creativehub')+'&body='+encodeURIComponent(reply):'';
 return <details className="enquiry-card"><summary><span className="enquiry-avatar">{name.charAt(0).toUpperCase()}</span><span><strong>{name}</strong><small>{get('Service required')||'Design enquiry'} · {get('Business or brand name')||'Client enquiry'}</small></span><span className="enquiry-open">View enquiry ↗</span></summary><div className="enquiry-body"><dl>{Object.entries(fields).filter(([k,v])=>typeof v==='string'&&v.trim()).map(([k,v])=><div key={k} style={{marginBottom:12}}><dt><strong>{k==='Phone number'?'WhatsApp number':k}</strong></dt><dd style={{marginLeft:0,whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{String(v)}</dd></div>)}</dl>
 {wa?<a className="dark" href={wa} target="_blank" rel="noopener noreferrer">Reply on WhatsApp ↗</a>:<p>No valid WhatsApp number available.</p>}
 <div className="form"><label>Reply message<textarea maxLength={10000} value={reply} onChange={e=>M(e.target.value)} /></label><button type="button" onClick={()=>M(draft)}>Reset reply message</button>
 {gmail?<a className="dark" href={gmail}>Reply in email app ↗</a>:<p>No valid client email address available for this enquiry.</p>}
 </div></div></details>
}
