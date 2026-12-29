"use client";
import {useEffect,useState} from 'react';
import {db} from '../lib/db';
type Asset={id:string;path:string;url:string;name:string;alt:string};
export async function uploadImage(f:File){
 if(!db)throw Error('Backend unavailable');
 const ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'} as Record<string,string>)[f.type];
 if(!ext||f.size>5000000)throw Error('Use JPG, PNG or WebP under 5 MB.');
 const path=crypto.randomUUID()+'.'+ext;
 const {error}=await db.storage.from('portfolio').upload(path,f,{contentType:f.type});
 if(error)throw Error(error.message);
 const url=db.storage.from('portfolio').getPublicUrl(path).data.publicUrl;
 const {error:err}=await db.from('media_assets').insert({path,url,name:f.name,alt:''});
 if(err)throw Error(err.message);
 return url;
}
export function MediaLibrary(){
 const [items,I]=useState<Asset[]>([]),[q,Q]=useState(''),[msg,M]=useState(''),[busy,B]=useState(false);
 async function load(){if(!db)return;const {data,error}=await db.from('media_assets').select('*').order('created_at',{ascending:false});if(error)M(error.message);else I(data||[])}
 useEffect(()=>{void load()},[]);
 async function upload(files:FileList|null){if(!files)return;B(true);try{for(const f of Array.from(files))await uploadImage(f);M('Upload complete.')}catch(e){M(String(e))}finally{B(false);void load()}}
 async function save(a:Asset){if(!db)return;const {error}=await db.from('media_assets').update({name:a.name,alt:a.alt}).eq('id',a.id);M(error?.message||'Media details saved.')}
 async function remove(a:Asset){if(!db)return; const [projects,settings,testimonials]=await Promise.all([db.from('projects').select('image,case_study'),db.from('site_settings').select('content'),db.from('testimonials').select('photo')]); if(projects.error||settings.error||testimonials.error){M('Could not verify media references.');return} if([projects.data,settings.data,testimonials.data].some(x=>JSON.stringify(x).includes(a.url))){M('This asset is in use. Remove its references first.');return} if(!confirm('Delete this unused asset permanently?'))return;
 const {error}=await db.storage.from('portfolio').remove([a.path]);if(error){M(error.message);return}
 const res=await db.from('media_assets').delete().eq('id',a.id);M(res.error?.message||'Deleted.');void load()}
 return <section className="section"><small>ADMIN / MEDIA</small><h2>Media library.</h2><label>Upload images (up to 5 MB each)<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={e=>void upload(e.target.files)}/></label><label>Search media<input value={q} onChange={e=>Q(e.target.value)}/></label>{msg&&<p role="status">{msg}</p>}<div className="projects">{items.filter(a=>a.name.toLowerCase().includes(q.toLowerCase())).map(a=><article key={a.id}><img className="cover" src={a.url} alt={a.alt||a.name}/><label>Name<input value={a.name} onChange={e=>I(v=>v.map(x=>x.id===a.id?{...x,name:e.target.value}:x))}/></label><label>Alt text<input value={a.alt} onChange={e=>I(v=>v.map(x=>x.id===a.id?{...x,alt:e.target.value}:x))}/></label><button onClick={()=>void save(a)}>Save</button> <button onClick={()=>void remove(a)}>Delete</button></article>)}</div></section>
}
