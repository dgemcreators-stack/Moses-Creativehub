"use client";
import {useEffect,useState} from 'react';
import {db} from '../lib/db';
export type Settings={name?:string;headline?:string;description?:string;about?:string;mission?:string;philosophy?:string;logo?:string;portrait?:string;whatsapp?:string;email?:string;instagram?:string;linkedin?:string;x?:string;behance?:string;tagline?:string;vision?:string;footer?:string;whatsappMessage?:string;heroLabel?:string;seoTitle?:string;seoDescription?:string;founder?:string;values?:string;process?:string;serviceDescriptions?:string;navWork?:string;navServices?:string;navAbout?:string;navContact?:string};
const contactDefaults={email:'mosescreativehub1@gmail.com',whatsapp:'+2349138283215'};
const keys:(keyof Settings)[]=['name','headline','description','about','mission','philosophy','logo','portrait','whatsapp','email','instagram','linkedin','x','behance','tagline','vision','footer','whatsappMessage','heroLabel','seoTitle','seoDescription','founder','values','process','serviceDescriptions','navWork','navServices','navAbout','navContact'];
export function SettingsEditor(){
 const [v,V]=useState<Settings>(contactDefaults),[msg,M]=useState('');
 useEffect(()=>{if(db)db.from('site_settings').select('content').eq('id','studio').maybeSingle().then(({data,error})=>{if(error)M(error.message);else V({...contactDefaults,...data?.content})})},[]);
 return <section className="section"><small>STUDIO SETTINGS</small><h2>Website content.</h2><form className="form" onSubmit={async e=>{e.preventDefault();if(!db)return;const {error}=await db.from('site_settings').upsert({id:'studio',content:v});M(error?error.message:'Settings saved.')}}>{keys.map(k=><label key={k}>{k}<input value={v[k]||''} onChange={e=>V({...v,[k]:e.target.value})}/></label>)}<button className="dark">Save settings</button></form>{msg&&<p role="status">{msg}</p>}</section>
}
export function useSettings(){const [v,V]=useState<Settings>({});useEffect(()=>{if(db)db.from('site_settings').select('content').eq('id','studio').maybeSingle().then(({data})=>V(data?.content||{}))},[]);return v}
