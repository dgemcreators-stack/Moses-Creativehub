"use client";
import {useEffect,useState} from 'react';
import {db} from '../lib/db';
type Test={id:string;name:string;business:string;quote:string;photo:string;approved:boolean;sort_order:number};
export function Testimonials(){
 const [items,I]=useState<Test[]>([]);
 useEffect(()=>{if(db)db.from('testimonials').select('*').eq('approved',true).order('sort_order').then(({data})=>I(data||[]))},[]);
 if(!items.length)return null;
 return <section className="section"><small>05 / CLIENT EXPERIENCE</small><h2>Trusted by Clients.</h2>{items.map(t=><blockquote key={t.id} className="testimonial"><p>“{t.quote}”</p><strong>{t.name}</strong>{t.business&&<p>{t.business}</p>}</blockquote>)}</section>
}
export function TestimonialEditor(){
 const [items,I]=useState<Test[]>([]),[name,N]=useState(''),[business,B]=useState(''),[quote,Q]=useState(''),[msg,M]=useState('');
 async function load(){if(db){const {data,error}=await db.from('testimonials').select('*').order('sort_order');if(error)M(error.message);else I(data||[])}}
 useEffect(()=>{void load()},[]);
 async function add(){if(!db)return;const {error}=await db.from('testimonials').insert({name,business,quote,approved:false});M(error?.message||'Draft saved. Approve to publish.');if(!error){N('');B('');Q('');void load()}}
 async function change(t:Test){if(!db)return;const {error}=await db.from('testimonials').update({name:t.name,business:t.business,quote:t.quote,photo:t.photo,approved:t.approved,sort_order:t.sort_order}).eq('id',t.id);M(error?.message||'Saved.');void load()}
 return <section className="section"><small>ADMIN / TESTIMONIALS</small><h2>Client testimonials.</h2><form className="form" onSubmit={e=>{e.preventDefault();void add()}}><label>Client name<input required value={name} onChange={e=>N(e.target.value)}/></label><label>Business<input value={business} onChange={e=>B(e.target.value)}/></label><label>Genuine testimonial<textarea required value={quote} onChange={e=>Q(e.target.value)}/></label><button className="dark">Save draft</button></form>{items.map(t=><article key={t.id} className="form"><label>Name<input value={t.name} onChange={e=>I(v=>v.map(x=>x.id===t.id?{...x,name:e.target.value}:x))}/></label><label>Business<input value={t.business} onChange={e=>I(v=>v.map(x=>x.id===t.id?{...x,business:e.target.value}:x))}/></label><label>Quote<textarea value={t.quote} onChange={e=>I(v=>v.map(x=>x.id===t.id?{...x,quote:e.target.value}:x))}/></label><label><input type="checkbox" checked={t.approved} onChange={e=>I(v=>v.map(x=>x.id===t.id?{...x,approved:e.target.checked}:x))}/> Approved for publication</label><button onClick={()=>void change(t)}>Save changes</button><button onClick={async()=>{if(db&&confirm('Delete testimonial?')){const {error}=await db.from('testimonials').delete().eq('id',t.id);M(error?.message||'Deleted');void load()}}}>Delete</button></article>)}{msg&&<p role="status">{msg}</p>}</section>
}
