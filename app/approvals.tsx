"use client";
import {useEffect,useState} from 'react';
import {db} from '../lib/db';
type Concept={id:string;project_id:string;title:string;storage_path:string};
type Project={id:string;title:string};
export function ReviewConcepts({projectId}:{projectId:string}){
 const [items,I]=useState<Concept[]>([]),[urls,U]=useState<Record<string,string>>({}),[notes,N]=useState<Record<string,string>>({}),[decisions,D]=useState<Record<string,string>>({}),[msg,M]=useState('');
 async function load(){if(!db)return;const {data,error}=await db.from('client_concepts').select('*').eq('project_id',projectId);if(error){M(error.message);return}I(data||[]);
 for(const c of data||[]){const {data:s}=await db.storage.from('client-files').createSignedUrl(c.storage_path,300);if(s)U(v=>({...v,[c.id]:s.signedUrl}));}
 const {data:a}=await db.from('client_approvals').select('concept_id,decision,note');D(Object.fromEntries((a||[]).map(x=>[x.concept_id,x.decision])));N(Object.fromEntries((a||[]).map(x=>[x.concept_id,x.note])));
 }
 useEffect(()=>{void load()},[projectId]);
 async function decide(id:string,decision:string){if(!db)return;const {data:{user}}=await db.auth.getUser();if(!user)return;
 if(decision==='revision'&&!notes[id]?.trim()){M('Please describe the revision requested.');return}
 const {error}=await db.from('client_approvals').upsert({concept_id:id,user_id:user.id,decision,note:notes[id]||''},{onConflict:'concept_id,user_id'});M(error?.message||'Decision saved.');if(!error)D(v=>({...v,[id]:decision}));
 }
 return <div>{items.map(c=><article className="form" key={c.id}><h4>{c.title}</h4>{urls[c.id]&&<a href={urls[c.id]} target="_blank" rel="noreferrer">Open private concept ↗</a>}{urls[c.id]&&!c.storage_path.endsWith('.pdf')&&<img className="cover" src={urls[c.id]} alt={c.title}/>}<label>Feedback<textarea maxLength={4000} value={notes[c.id]||''} onChange={e=>N(v=>({...v,[c.id]:e.target.value}))}/></label><p>Decision: {decisions[c.id]||'Pending'}</p><div className="actions"><button onClick={()=>void decide(c.id,'approved')}>Approve design</button><button onClick={()=>void decide(c.id,'revision')}>Request revision</button></div></article>)}{msg&&<p role="status">{msg}</p>}</div>
}
export function ApprovalManager(){
 const [projects,P]=useState<Project[]>([]),[id,D]=useState(''),[title,T]=useState(''),[file,F]=useState<File|null>(null),[msg,M]=useState(''),[busy,B]=useState(false),[decisions,A]=useState<unknown[]>([]);
 useEffect(()=>{if(db)db.from('client_projects').select('id,title').then(({data,error})=>error?M(error.message):P(data||[]))},[]);
 async function publish(){if(!db||!file||!id)return;const ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','application/pdf':'pdf'} as Record<string,string>)[file.type];if(!ext||file.size>10000000){M('Use an image or PDF under 10 MB.');return}
 B(true);const path=id+'/'+crypto.randomUUID()+'.'+ext;
 const up=await db.storage.from('client-files').upload(path,file,{contentType:file.type});if(up.error){M(up.error.message);B(false);return}
 const {error}=await db.from('client_concepts').insert({project_id:id,title,storage_path:path});if(error){await db.storage.from('client-files').remove([path]);M(error.message)}else{M('Concept shared with client.');T('');F(null)}B(false);
 }
 async function view(){if(!db)return;const {data,error}=await db.from('client_approvals').select('*,client_concepts(title,project_id)');if(error)M(error.message);else A(data||[])}
 return <section className="section"><small>ADMIN / CLIENT REVIEW</small><h2>Concept approvals.</h2><form className="form" onSubmit={e=>{e.preventDefault();void publish()}}><label>Client project<select required value={id} onChange={e=>D(e.target.value)}><option value="">Select project</option>{projects.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label><label>Concept title<input required value={title} onChange={e=>T(e.target.value)}/></label><label>Private file<input type="file" required accept="image/jpeg,image/png,image/webp,application/pdf" onChange={e=>F(e.target.files?.[0]||null)}/></label><button disabled={busy} className="dark">Share concept</button></form><button onClick={()=>void view()}>Refresh decisions</button>{decisions.map((d,i)=><pre key={i}>{JSON.stringify(d,null,2)}</pre>)}{msg&&<p role="status">{msg}</p>}</section>
}
