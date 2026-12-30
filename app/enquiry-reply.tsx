"use client";
import {useState} from 'react';
import {db} from '../lib/db';
export default function EnquiryReply({id,details}:{id:string;details:unknown}){
 const [message,M]=useState(''),[status,S]=useState(''),[busy,B]=useState(false);
 async function send(){
 if(!db||!message.trim()||busy)return;B(true);S('Sending…');
 try{const {data}=await db.auth.getSession();if(!data.session)throw Error('Sign in again.');
 const res=await fetch('/api/enquiry/reply',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+data.session.access_token},body:JSON.stringify({id,message})});
 const result=await res.json();if(!res.ok)throw Error(result.error||'Could not send.');M('');S('Reply accepted by email provider.');
 }catch(e){S(e instanceof Error?e.message:'Could not send.')}finally{B(false)}
 }
 return <article className="case-section"><pre>{JSON.stringify(details,null,2)}</pre><form className="form" onSubmit={e=>{e.preventDefault();void send()}}><label>Reply to client<textarea required maxLength={10000} value={message} onChange={e=>M(e.target.value)}/></label><button className="dark" disabled={busy||!message.trim()}>Send email reply</button></form>{status&&<p role="status">{status}</p>}</article>
}
