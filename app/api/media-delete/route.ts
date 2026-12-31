import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function POST(req:Request){
 try{
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!anon||!service)return NextResponse.json({error:'Server configuration missing.'},{status:503});
  const token=req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if(!token)return NextResponse.json({error:'Please sign in again.'},{status:401});
  const userDb=createClient(url,anon,{global:{headers:{Authorization:'Bearer '+token}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error:userError}=await userDb.auth.getUser(token);
  if(userError||!user)return NextResponse.json({error:'Your session expired. Sign in again.'},{status:401});
  const {data:admin,error:adminError}=await userDb.rpc('is_studio_admin');
  if(adminError||admin!==true)return NextResponse.json({error:'Administrator permission required.'},{status:403});
  const body=await req.json();
  const ids=Array.isArray(body?.ids)?[...new Set(body.ids.filter((x:unknown)=>typeof x==='string'&&x.length<100))]:[];
  if(!ids.length||ids.length>500)return NextResponse.json({error:'Select between 1 and 500 images.'},{status:400});
  const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:assets,error:assetError}=await db.from('media_assets').select('id,path,url').in('id',ids);
  if(assetError)return NextResponse.json({error:'Could not load selected images: '+assetError.message},{status:500});
  if(!assets?.length)return NextResponse.json({error:'No selected images were found.'},{status:404});
  const [projects,settings,testimonials]=await Promise.all([
   db.from('projects').select('image,case_study'),
   db.from('site_settings').select('content'),
   db.from('testimonials').select('photo')
  ]);
  if(projects.error||settings.error||testimonials.error)return NextResponse.json({error:'Could not check image usage. Nothing was deleted.'},{status:500});
  // Inspect actual stored values, not serialized object keys or formatting.
  // This avoids false positives caused by searching a whole JSON document as text.
  const containsUrl=(value:unknown,target:string):boolean=>{
   if(typeof value==='string')return value===target||value.includes(target);
   if(Array.isArray(value))return value.some(item=>containsUrl(item,target));
   if(value&&typeof value==='object')return Object.values(value as Record<string,unknown>).some(item=>containsUrl(item,target));
   return false;
  };
  const references=(a:{url:string})=>{
   const found:string[]=[];
   for(const p of projects.data||[]){
    if(p.image===a.url)found.push('Portfolio project cover');
    if(containsUrl(p.case_study,a.url))found.push('Portfolio project case study');
   }
   for(const x of settings.data||[])if(containsUrl(x.content,a.url))found.push('Website settings');
   for(const x of testimonials.data||[])if(x.photo===a.url)found.push('Testimonial photo');
   return [...new Set(found)];
  };
  const checked=assets.map(a=>({asset:a,usedIn:references(a)}));
  const safe=checked.filter(x=>x.usedIn.length===0).map(x=>x.asset);
  const kept=checked.filter(x=>x.usedIn.length>0);
  // Remove every selected item from the admin library. Only delete the actual
  // storage object when no live website content references it.
  for(let i=0;i<safe.length;i+=100){
   const batch=safe.slice(i,i+100);
   const {error}=await db.storage.from('portfolio').remove(batch.map(a=>a.path));
   if(error)return NextResponse.json({error:'Storage deletion failed: '+error.message,deleted:0},{status:500});
  }
  const {data:removed,error:deleteError}=await db.from('media_assets').delete().in('id',assets.map(a=>a.id)).select('id');
  if(deleteError)return NextResponse.json({error:'Could not remove images from the media library: '+deleteError.message},{status:500});
  const removedCount=(removed||[]).length;
  if(removedCount!==assets.length)return NextResponse.json({error:'Only '+removedCount+' of '+assets.length+' selected library records were removed. Refresh and try again.'},{status:500});
  return NextResponse.json({
   deleted:removedCount,storageDeleted:safe.length,kept:kept.length,
   message:removedCount+' image(s) removed from the Media Library. '+safe.length+' unused file(s) permanently deleted. '+kept.length+' file(s) still used by your website were safely kept online so existing portfolio pages do not break.'
  });
 }catch(e){console.error('Media bulk delete failed',e instanceof Error?e.message:'unknown');return NextResponse.json({error:'Unexpected server error while deleting images.'},{status:500});}
}
