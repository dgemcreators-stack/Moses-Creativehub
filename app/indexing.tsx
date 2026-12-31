"use client";
import {useEffect,useState} from 'react';
import {db} from '../lib/db';
type Log={id:string;created_at:string;success:boolean;http_status:number|null;url_count:number;project_id:string|null};
export default function Indexing(){
 const [logs,L]=useState<Log[]>([]),[message,M]=useState(''),[busy,B]=useState(false);
 async function load(){if(!db)return;const {data,error}=await db.from('indexnow_logs').select('*').order('created_at',{ascending:false}).limit(50);if(error)M('History unavailable. Run the IndexNow SQL setup in Supabase.');else L(data||[])}
 useEffect(()=>{void load()},[]);
 async function submit(){if(!db)return;B(true);M('');try{const {data}=await db.auth.getSession();if(!data.session)throw new Error('Sign in again.');const r=await fetch('/api/indexnow',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+data.session.access_token},body:JSON.stringify({all:true})});const j=await r.json();M(r.ok?'Submitted '+j.urlCount+' URLs to IndexNow.':j.error||'Submission failed.');await load()}catch(e){M(String(e))}finally{B(false)}}
 return <section className="section"><small>SEARCH ENGINE / INDEXNOW</small><h2>Search indexing.</h2><p>Submit published project URLs and review recent notifications. Acceptance does not guarantee indexing.</p><button className="dark" disabled={busy} onClick={()=>void submit()}>{busy?'Submitting…':'Submit all published URLs'}</button> <button onClick={()=>void load()}>Refresh history</button>{message&&<p role="status">{message}</p>}<h3>Submission history</h3>{logs.length===0?<p>No recorded submissions yet.</p>:logs.map(l=><div className="between" key={l.id}><span>{new Date(l.created_at).toLocaleString()} · {l.project_id?'Project update':'Manual submission'} · {l.url_count} URLs</span><strong>{l.success?'Accepted':'Failed'} {l.http_status||''}</strong></div>)}</section>
}
