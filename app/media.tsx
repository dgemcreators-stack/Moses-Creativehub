"use client";
import {useEffect,useState} from 'react';
import {db,categories} from '../lib/db';
type Asset={id:string;path:string;url:string;name:string;alt:string};
export async function uploadImage(f:File){
 if(!db)throw Error('Backend unavailable');
 const ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'} as Record<string,string>)[f.type];
 if(!ext)throw Error('Use JPG, PNG or WebP images.');
 if(f.size>5000000)throw Error('Image exceeds 5 MB. Please reduce its size and try again.');
 const bytes=new Uint8Array(16); crypto.getRandomValues(bytes);
 const path=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')+'.'+ext;
 const {error}=await db.storage.from('portfolio').upload(path,f,{contentType:f.type});
 if(error)throw Error('Storage upload failed: '+error.message);
 const url=db.storage.from('portfolio').getPublicUrl(path).data.publicUrl;
 const {error:err}=await db.from('media_assets').insert({path,url,name:f.name,alt:''});
 if(err)throw Error('Media library save failed: '+err.message);
 return url;
}
export function MediaLibrary(){
 const [items,I]=useState<Asset[]>([]),[q,Q]=useState(''),[msg,M]=useState(''),[busy,B]=useState(false),[selected,Select]=useState<string[]>([]),[category,Category]=useState(categories[0]),[featured,Featured]=useState(false);
 function toggle(id:string){Select(v=>v.includes(id)?v.filter(x=>x!==id):[...v,id])}
 async function publish(){if(!db||!selected.length||busy)return;B(true);M('Publishing selected designs…');try{const rows=items.filter(a=>selected.includes(a.id)).map(a=>({title:(a.name.replace(/\.[^.]+$/,'').trim()||'Untitled design').slice(0,200),category,description:a.alt||'',image:a.url,featured,published:true}));const used=new Set<string>();for(let i=0;i<rows.length;i+=100){const {data:existing,error:lookupError}=await db.from('projects').select('image').in('image',rows.slice(i,i+100).map(r=>r.image));if(lookupError)throw Error(lookupError.message);for(const x of existing||[])used.add(x.image)}const fresh=rows.filter(r=>!used.has(r.image));for(let i=0;i<fresh.length;i+=100){const {error}=await db.from('projects').insert(fresh.slice(i,i+100));if(error)throw Error(error.message)}Select([]);M(fresh.length+' designs published. '+(rows.length-fresh.length)+' already exist in the portfolio.')}catch(e){M(String(e))}finally{B(false)}}
 async function load(){if(!db)return;const all:Asset[]=[];for(let start=0;;start+=500){const {data,error}=await db.from('media_assets').select('*').order('created_at',{ascending:false}).order('id',{ascending:false}).range(start,start+499);if(error){M(error.message);return}all.push(...(data||[]));if(!data||data.length<500)break}I(all)}
 useEffect(()=>{void load()},[]);
 async function upload(files:File[]|null){if(!files||busy)return;const list=Array.from(files);if(!list.length)return;B(true);let ok=0;const errors:string[]=[];for(const f of list){try{M('Uploading '+(ok+errors.length+1)+' of '+list.length+'…');await uploadImage(f);ok++}catch(e){errors.push(f.name+': '+String(e))}}M(ok+' uploaded.'+(errors.length?' Failed: '+errors.join('; '):' Scroll down to select uploaded designs, then tap Publish selected.'));B(false);void load()}
 async function save(a:Asset){if(!db)return;const {error}=await db.from('media_assets').update({name:a.name,alt:a.alt}).eq('id',a.id);M(error?.message||'Media details saved.')}
 async function remove(a:Asset){if(!db)return; const [projects,settings,testimonials]=await Promise.all([db.from('projects').select('image,case_study'),db.from('site_settings').select('content'),db.from('testimonials').select('photo')]); if(projects.error||settings.error||testimonials.error){M('Could not verify media references.');return} if([projects.data,settings.data,testimonials.data].some(x=>JSON.stringify(x).includes(a.url))){M('This asset is in use. Remove its references first.');return} if(!confirm('Delete this unused asset permanently?'))return;
 const {error}=await db.storage.from('portfolio').remove([a.path]);if(error){M(error.message);return}
 const res=await db.from('media_assets').delete().eq('id',a.id);M(res.error?.message||'Deleted.');void load()}
 return <section className="section"><small>ADMIN / MEDIA</small><h2>Media library.</h2><label>Upload any number of images (5 MB each)<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={e=>{const files=Array.from(e.currentTarget.files||[]);e.currentTarget.value='';void upload(files)}}/></label>{msg&&<p role="status" style={{overflowWrap:'anywhere',fontWeight:600}}>{msg}</p>}<p>Uploading adds designs to the media library. Select designs and publish them to display them in the public portfolio.</p><label>Portfolio category<select value={category} onChange={e=>Category(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label><input type="checkbox" checked={featured} onChange={e=>Featured(e.target.checked)}/> Feature on homepage</label><button disabled={busy||!selected.length} onClick={()=>void publish()}>Publish selected ({selected.length})</button><button disabled={busy} onClick={()=>Select(items.filter(a=>a.name.toLowerCase().includes(q.toLowerCase())).map(a=>a.id))}>Select all shown</button><button disabled={busy} onClick={()=>Select([])}>Clear selection</button><label>Search media<input value={q} onChange={e=>Q(e.target.value)}/></label><div className="projects">{items.filter(a=>a.name.toLowerCase().includes(q.toLowerCase())).map(a=><article key={a.id}><label><input type="checkbox" checked={selected.includes(a.id)} disabled={busy} onChange={()=>toggle(a.id)}/> Select to publish</label><img className="cover" src={a.url} alt={a.alt||a.name}/><label>Name<input value={a.name} onChange={e=>I(v=>v.map(x=>x.id===a.id?{...x,name:e.target.value}:x))}/></label><label>Alt text<input value={a.alt} onChange={e=>I(v=>v.map(x=>x.id===a.id?{...x,alt:e.target.value}:x))}/></label><button onClick={()=>void save(a)}>Save</button> <button onClick={()=>void remove(a)}>Delete</button></article>)}</div></section>
}
