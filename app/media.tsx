"use client";
import {useEffect,useState} from 'react';
import {db,categories} from '../lib/db';
type Asset={id:string;path:string;url:string;name:string;alt:string;category:string};
export async function uploadImage(f:File,category=''){
 if(!db)throw Error('Backend unavailable');
 const ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'} as Record<string,string>)[f.type];
 if(!ext)throw Error('Use JPG, PNG or WebP images.');
 if(f.size>5000000)throw Error('Image exceeds 5 MB. Please reduce its size and try again.');
 const bytes=new Uint8Array(16); crypto.getRandomValues(bytes);
 const path=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')+'.'+ext;
 const {error}=await db.storage.from('portfolio').upload(path,f,{contentType:f.type});
 if(error)throw Error('Storage upload failed: '+error.message);
 const url=db.storage.from('portfolio').getPublicUrl(path).data.publicUrl;
 const {error:err}=await db.from('media_assets').insert({path,url,name:f.name,alt:'',category});
 if(err)throw Error('Media library save failed: '+err.message);
 return url;
}
export function MediaLibrary(){
 const [items,I]=useState<Asset[]>([]),[q,Q]=useState(''),[msg,M]=useState(''),[busy,B]=useState(false),[selected,Select]=useState<string[]>([]),[category,Category]=useState(categories[0]),[uploadCategory,UploadCategory]=useState(categories[0]),[mediaCategory,MediaCategory]=useState('All designs'),[collectionTitle,CollectionTitle]=useState(''),[featured,Featured]=useState(false),[visibleCount,VisibleCount]=useState(60),[progress,Progress]=useState({done:0,total:0});
 function toggle(id:string){Select(v=>v.includes(id)?v.filter(x=>x!==id):[...v,id])}
 async function publish(){
  if(!db||!selected.length||busy)return;
  const chosen=selected.map(id=>items.find(a=>a.id===id)).filter((a):a is Asset=>!!a);
  const title=collectionTitle.trim();
  if(!title){M('Enter the brand or project name before publishing.');return}
  if(!chosen.length){M('Select at least one design.');return}
  B(true);M('Creating your design collection…');
  try{
   const {data:existing,error:lookupError}=await db.from('projects').select('id').eq('title',title).eq('category',category).limit(1);
   if(lookupError)throw Error(lookupError.message);
   if(existing?.length)throw Error('A collection with this name already exists in this category. Choose a different name or edit the existing project.');
   const {error}=await db.from('projects').insert({
    title,category,description:chosen[0].alt||('Selected '+category.toLowerCase()+' work for '+title+'.'),
    image:chosen[0].url,featured,published:true,
    case_study:{sections:{},gallery:chosen.slice(1).map(a=>a.url)}
   });
   if(error)throw Error(error.message);
   Select([]);CollectionTitle('');M('Collection published: '+title+' · '+chosen.length+' design'+(chosen.length===1?'':'s')+'. Visitors can open it to view the full collection.');
  }catch(e){M(e instanceof Error?e.message:String(e))}finally{B(false)}
 }
 async function load(){if(!db)return;const all:Asset[]=[];for(let start=0;;start+=500){const {data,error}=await db.from('media_assets').select('*').order('created_at',{ascending:false}).order('id',{ascending:false}).range(start,start+499);if(error){M(error.message);return}all.push(...(data||[]));if(!data||data.length<500)break}I(all)}
 useEffect(()=>{void load()},[]);
 async function upload(files:File[]|null){if(!files||busy)return;const list=Array.from(files);if(!list.length)return;B(true);let next=0,ok=0,done=0;const errors:string[]=[];Progress({done:0,total:list.length});M('Preparing '+list.length+' designs…');const worker=async()=>{while(true){const index=next++;if(index>=list.length)return;const f=list[index];try{await uploadImage(f,uploadCategory);ok++}catch(e){errors.push(f.name+': '+(e instanceof Error?e.message:String(e)))}finally{done++;Progress({done,total:list.length});M('Uploading designs · '+done+' of '+list.length+' complete · '+ok+' successful')}}};try{await Promise.all(Array.from({length:Math.min(4,list.length)},()=>worker()));M(ok+' of '+list.length+' designs uploaded successfully.'+(errors.length?' '+errors.length+' failed: '+errors.slice(0,5).join(' | '):' Select the designs you want to place in a brand collection.'));VisibleCount(60);await load()}finally{B(false)}}
 async function save(a:Asset){if(!db)return;const {error}=await db.from('media_assets').update({name:a.name,alt:a.alt,category:a.category||''}).eq('id',a.id);M(error?.message||'Media details saved.')}
 async function removeSelected(){
  if(!db||busy||!selected.length)return;
  const ids=[...selected];
  if(!confirm('Permanently delete '+ids.length+' selected image'+(ids.length===1?'':'s')+'? Images used by the website will be protected.'))return;
  B(true);M('Deleting selected images…');
  try{
   const {data:{session},error:sessionError}=await db.auth.getSession();
   if(sessionError||!session?.access_token)throw Error('Your admin session has expired. Sign in again.');
   const response=await fetch('/api/media-delete',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify({ids})});
   const result=await response.json();
   if(!response.ok)throw Error(result.error||'Bulk deletion failed.');
   if(result.deleted===0){M(result.message||'No images were deleted.');return}
   await load();
   Select(v=>v.filter(id=>!ids.includes(id)));
   M(result.message||'Deleted '+result.deleted+' images.');
  }catch(e){M(e instanceof Error?e.message:String(e));}
  finally{B(false)}
 }
 async function remove(a:Asset){
  if(!db||busy)return;
  if(!confirm('Permanently delete '+a.name+' from the Media Library and the live website?'))return;
  B(true);M('Removing image from the Media Library and website…');
  try{
   const {data:{session},error:sessionError}=await db.auth.getSession();
   if(sessionError||!session?.access_token)throw Error('Your admin session has expired. Sign in again.');
   const response=await fetch('/api/media-delete',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify({ids:[a.id]})});
   const result=await response.json();
   if(!response.ok)throw Error(result.error||'Image deletion failed.');
   await load();Select(v=>v.filter(id=>id!==a.id));M(result.message||'Image deleted from the library and website.');
  }catch(e){M(e instanceof Error?e.message:String(e));}
  finally{B(false)}
 }
 const shown=items.filter(a=>(mediaCategory==='All designs'||(mediaCategory==='Unassigned'?!a.category:a.category===mediaCategory))&&a.name.toLowerCase().includes(q.toLowerCase()));
 return <section className="section"><small>ADMIN / MEDIA</small><h2>Media library.</h2><label>Category for new uploads<select value={uploadCategory} disabled={busy} onChange={e=>UploadCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label>Upload any number of images (5 MB each)<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={e=>{const files=Array.from(e.currentTarget.files||[]);e.currentTarget.value='';void upload(files)}}/></label>{msg&&<p role="status" style={{overflowWrap:'anywhere',fontWeight:600}}>{msg}</p>}{busy&&<div aria-live="polite" style={{height:6,background:'#ddd',borderRadius:8,overflow:'hidden',margin:'12px 0'}}><div style={{height:'100%',width:(progress.total?progress.done/progress.total*100:0)+'%',background:'#890B03',transition:'width .2s'}}/></div>}<p>Upload your designs first, then select all the images belonging to one brand and publish them together as a single portfolio collection.</p><label>Collection / brand name<input required value={collectionTitle} onChange={e=>CollectionTitle(e.target.value)} placeholder="e.g. ZOE Family Hub"/></label><label>Portfolio category<select value={category} onChange={e=>Category(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label><input type="checkbox" checked={featured} onChange={e=>Featured(e.target.checked)}/> Feature on homepage</label><p>{selected.length} designs selected. The first selected design will be the cover; the rest will appear inside the collection.</p><button disabled={busy||!selected.length||!collectionTitle.trim()} onClick={()=>void publish()}>Publish as one collection ({selected.length})</button><button disabled={busy} onClick={()=>Select(shown.slice(0,visibleCount).map(a=>a.id))}>Select all shown</button><button disabled={busy} onClick={()=>Select([])}>Clear selection</button><button type="button" disabled={busy||!selected.length} onClick={()=>void removeSelected()}>Delete selected ({selected.length})</button><label>Filter media by category<select value={mediaCategory} onChange={e=>{MediaCategory(e.target.value);Select([]);VisibleCount(60)}}><option>All designs</option><option>Unassigned</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label>Search media<input value={q} onChange={e=>Q(e.target.value)}/></label><p>{shown.length} designs in this view.</p><div className="projects">{shown.slice(0,visibleCount).map(a=><article key={a.id}><label><input type="checkbox" checked={selected.includes(a.id)} disabled={busy} onChange={()=>toggle(a.id)}/> Select for collection</label><img className="cover" src={a.url} alt={a.alt||a.name} loading="lazy" decoding="async"/><label>Name<input value={a.name} onChange={e=>I(v=>v.map(x=>x.id===a.id?{...x,name:e.target.value}:x))}/></label><label>Alt text<input value={a.alt} onChange={e=>I(v=>v.map(x=>x.id===a.id?{...x,alt:e.target.value}:x))}/></label><label>Assigned category<select value={a.category||''} onChange={e=>I(v=>v.map(x=>x.id===a.id?{...x,category:e.target.value}:x))}><option value="">Unassigned</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label><button onClick={()=>void save(a)}>Save</button> <button onClick={()=>void remove(a)}>Delete</button></article>)}</div>{!shown.length&&<p>No designs found in this category.</p>}{shown.length>visibleCount&&<button disabled={busy} onClick={()=>VisibleCount(v=>v+60)}>Load 60 more designs</button>}</section>
}
