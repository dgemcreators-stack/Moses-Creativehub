"use client";
import {useState,useEffect} from 'react';
import {db} from '../lib/db';
type Row={id:string;user_id:string;title:string;status:string;updates:string;milestones:unknown[]};
const statuses=['Enquiry Received','Under Review','Strategy','Design in Progress','Revision','Awaiting Approval','Changes Requested','Approved','Completed','Delivered'];
export default function ClientManager(){
 const [rows,R]=useState<Row[]>([]),[user,U]=useState(''),[title,T]=useState(''),[status,S]=useState(statuses[0]),[updates,V]=useState(''),[id,I]=useState(''),[msg,M]=useState(''),[feedback,F]=useState<{id:string;message:string}[]>([]);
 async function refresh(){if(!db)return;const a=await db.from('client_projects').select('*');if(a.error)M(a.error.message);else R(a.data||[]);const b=await db.from('client_feedback').select('id,message');if(!b.error)F(b.data||[])}
 useEffect(()=>{void refresh()},[]);
 async function save(){if(!db)return;const data={user_id:user,title,status,updates};const result=id?await db.from('client_projects').update(data).eq('id',id):await db.from('client_projects').insert(data);M(result.error?result.error.message:'Client project saved.');if(!result.error){I('');T('');U('');V('');void refresh()}}
 return <section className="section muted"><small>CLIENT WORKSPACE MANAGEMENT</small><h2>Client projects</h2><form className="form" onSubmit={e=>{e.preventDefault();void save()}}><label>Client Auth user UUID<input required value={user} onChange={e=>U(e.target.value)}/></label><label>Project title<input required value={title} onChange={e=>T(e.target.value)}/></label><label>Status<select value={status} onChange={e=>S(e.target.value)}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label><label>Project update<textarea value={updates} onChange={e=>V(e.target.value)}/></label><button className="dark">{id?'Update project':'Assign project'}</button></form>{msg&&<p role="status">{msg}</p>}{rows.map(x=><div className="between" key={x.id}><span>{x.title} — {x.status}</span><button onClick={()=>{I(x.id);U(x.user_id);T(x.title);S(x.status);V(x.updates)}}>Edit</button></div>)}<h3>Client feedback</h3>{feedback.map(x=><p key={x.id}>{x.message}</p>)}</section>
}
