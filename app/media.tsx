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
 const [items,I]=useState<Asset[]>([]),[q,Q]=useState(''),[msg,M]=useState(''),[busy,B]=useState(false),[selected,Select]=useState<string[]>([]),[category,Category]=useState(categories[0]),[collectionTitle,CollectionTitle]=useState(''),[featured,Featured]=useState(false),[visibleCount,VisibleCount]=useState(60),[progress,Progress]=useState({done:0,total:0});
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
 async function upload(files:File[]|null){if(!files||busy)return;const list=Array.from(files);if(!list.length)return;B(true);let next=0,ok=0,done=0;const errors:string[]=[];Progress({done:0,total:list.length});M('Preparing '+list.length+' designs…');const worker=async()=>{while(true){const index=next++;if(index>=list.length)return;const f=list[index];try{await uploadImage(f);ok++}catch(e){errors.push(f.name+': '+(e instanceof Error?e.message:String(e)))}finally{done++;Progress({done,total:list.length});M('Uploading designs · '+done+' of '+list.length+' complete · '+ok+' successful')}}};try{await Promise.all(Array.from({length:Math.min(4,list.length)},()=>worker()));M(ok+' of '+list.length+' designs uploaded successfully.'+(errors.length?' '+errors.length+' failed: '+errors.slice(0,5).join(' | '):' Select the designs you want to place in a brand collection.'));VisibleCount(60);await load()}finally{B(false)}}
 async function save(a:Asset){if(!db)return;const {error}=await db.from('media_assets').update({name:a.name,alt:a.alt}).eq('id',a.id);M(error?.message||'Media details saved.')}
 async function removeSelected(){
  if(!db||busy||!selected.length)return;
  const chosen=items.filter(a=>selected.includes(a.id));
  if(!chosen.length){M('Select images to delete first.');return}
  if(!confirm('Permanently delete '+chosen.length+' selected image'+(chosen.length===1?'':'s')+'? Images used by portfolio projects, website settings or testimonials will be kept.'))return;
  B(true);M('Checking selected images…');
  try{
   const [projects,settings,testimonials]=await Promise.all([
    db.from('projects').select('image,case_study'),
    db.from('site_settings').select('content'),
    db.from('testimonials').select('photo')
   ]);
   if(projects.error||settings.error||testimonials.error)throw Error('Could not verify image references. '+(projects.error?.message||settings.error?.message||testimonials.error?.message||''));
   const used=(a:Asset)=> (projects.data||[]).some(p=>p.image===a.url||JSON.stringify(p.case_study||{}).includes(a.url))||(settings.data||[]).some(x=>JSON.stringify(x.content||{}).includes(a.url))||(testimonials.data||[]).some(x=>x.photo===a.url);
   const safe=chosen.filter(a=>!used(a)),kept=chosen.length-safe.length;
   if(!safe.length){M('None deleted: all '+kept+' selected images are currently in use.');return}
   let removed=0;
   for(let i=0;i<safe.length;i+=100){
    const batch=safe.slice(i,i+100);
    const {error}=await db.storage.from('portfolio').remove(batch.map(a=>a.path));
    if(error)throw Error('Storage deletion stopped after '+removed+' images: '+error.message);
    const {data,error:rowError}=await db.from('media_assets').delete().in('id',batch.map(a=>a.id)).select('id');
    if(rowError)throw Error('Storage files removed, but media records could not be deleted: '+rowError.message);
    removed+=(data||[]).length;
   }
   const deletedIds=new Set(safe.slice(0,removed).map(a=>a.id));
   I(v=>v.filter(a=>!deletedIds.has(a.id)));
   Select(v=>v.filter(id=>!deletedIds.has(id)));
   M(removed+' image'+(removed===1?'':'s')+' deleted successfully.'+(kept?' '+kept+' kept because they are in use.':''));
  }catch(e){M(e instanceof Error?e.message:String(e));void load()}
  finally{B(false)}
 }
 async function remove(a:Asset){
  if(!db||busy)return;
  const [projects,settings,testimonials]=await Promise.all([
   db.from('projects').select('id,title,image,case_study'),
   db.from('site_settings').select('content'),
   db.from('testimonials').select('photo')
  ]);
  if(projects.error||settings.error||testimonials.error){M('Could not check whether this image is being used. '+(projects.error?.message||settings.error?.message||testimonials.error?.message||''));return}
  const referenced=[...(projects.data||[]).filter(p=>p.image===a.url||JSON.stringify(p.case_study||{}).includes(a.url)).map(p=>p.title),...(settings.data||[]).filter(x=>JSON.stringify(x.content||{}).includes(a.url)).map(()=> 'Website settings'),...(testimonials.data||[]).filter(x=>x.photo===a.url).map(()=> 'A testimonial')];
  if(referenced.length){M('Cannot delete this image yet. It is being used by: '+referenced.join(', ')+'. Remove it from those places first.');return}
  if(!confirm('Permanently delete '+a.name+' from the media library and storage?'))return;
  B(true);M('Deleting image…');
  try{
   const {error:storageError}=await db.storage.from('portfolio').remove([a.path]);
   if(storageError)throw Error('Storage deletion failed: '+storageError.message);
   const {data,error:rowError}=await db.from('media_assets').delete().eq('id',a.id).select('id');
   if(rowError)throw Error('Media record deletion failed: '+rowError.message);
   if(!data?.length)throw Error('The image record was not deleted. Check the media_assets delete permission in Supabase.');
   I(v=>v.filter(x=>x.id!==a.id));Select(v=>v.filter(id=>id!==a.id));M('Image deleted successfully.');
  }catch(e){M(e instanceof Error?e.message:String(e));void load()}
  finally{B(false)}
 }
 const shown=items.filter(a=>a.name.toLowerCase().includes(q.toLowerCase()));
 return <section className="section"><small>ADMIN / MEDIA</small><h2>Media library.</h2><label>Upload any number of images (5 MB each)<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={e=>{const files=Array.from(e.currentTarget.files||[]);e.currentTarget.value='';void upload(files)}}/></label>{msg&&<p role="status" style={{overflowWrap:'anywhere',fontWeight:600}}>{msg}</p>}{busy&&<div aria-live="polite" style={{height:6,background:'#ddd',borderRadius:8,overflow:'hidden',margin:'12px 0'}}><div style={{height:'100%',width:(progress.total?progress.done/progress.total*100:0)+'%',background:'#890B03',transition:'width .2s'}}/></div>}<p>Upload your designs first, then select all the images belonging to one brand and publish them together as a single portfolio collection.</p><label>Collection / brand name<input required value={collectionTitle} onChange={e=>CollectionTitle(e.target.value)} placeholder="e.g. ZOE Family Hub"/></label><label>Portfolio category<select value={category} onChange={e=>Category(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label><input type="checkbox" checked={featured} onChange={e=>Featured(e.target.checked)}/> Feature on homepage</label><p>{selected.length} designs selected. The first selected design will be the cover; the rest will appear inside the collection.</p><button disabled={busy||!selected.length||!collectionTitle.trim()} onClick={()=>void publish()}>Publish as one collection ({selected.length})</button><button disabled={busy} onClick={()=>Select(shown.slice(0,visibleCount).map(a=>a.id))}>Select all shown</button><button disabled={busy} onClick={()=>Select([])}>Clear selection</button><button type="button" disabled={busy||!selected.length} onClick={()=>void removeSelected()}>Delete selected ({selected.length})</button><label>Search media<input value={q} onChange={e=>Q(e.target.value)}/></label><div className="projects">{shown.slice(0,visibleCount).map(a=><article key={a.id}><label><input type="checkbox" checked={selected.includes(a.id)} disabled={busy} onChange={()=>toggle(a.id)}/> Select for collection</label><img className="cover" src={a.url} alt={a.alt||a.name} loading="lazy" decoding="async"/><label>Name<input value={a.name} onChange={e=>I(v=>v.map(x=>x.id===a.id?{...x,name:e.target.value}:x))}/></label><label>Alt text<input value={a.alt} onChange={e=>I(v=>v.map(x=>x.id===a.id?{...x,alt:e.target.value}:x))}/></label><button onClick={()=>void save(a)}>Save</button> <button onClick={()=>void remove(a)}>Delete</button></article>)}</div>{shown.length>visibleCount&&<button disabled={busy} onClick={()=>VisibleCount(v=>v+60)}>Load 60 more designs</button>}</section>
}
