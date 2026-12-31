import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
export const runtime='nodejs';
export const dynamic='force-dynamic';

const removeUrl=(value:unknown,target:string):unknown=>{
 if(typeof value==='string')return value===target?undefined:value.includes(target)?value.replaceAll(target,''):value;
 if(Array.isArray(value))return value.map(item=>removeUrl(item,target)).filter(item=>item!==undefined);
 if(value&&typeof value==='object'){
  const result:Record<string,unknown>={};
  for(const [key,item] of Object.entries(value as Record<string,unknown>)){
   const next=removeUrl(item,target);
   if(next!==undefined)result[key]=next;
  }
  return result;
 }
 return value;
};
const findUrls=(value:unknown):string[]=>{
 if(typeof value==='string')return /^https?:\/\//i.test(value)?[value]:[];
 if(Array.isArray(value))return value.flatMap(findUrls);
 if(value&&typeof value==='object')return Object.values(value as Record<string,unknown>).flatMap(findUrls);
 return [];
};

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
   db.from('projects').select('id,title,image,case_study,published'),
   db.from('site_settings').select('id,content'),
   db.from('testimonials').select('id,photo')
  ]);
  if(projects.error||settings.error||testimonials.error)return NextResponse.json({error:'Could not load website content. Nothing was changed.'},{status:500});

  let projectUpdates=0,settingsUpdates=0,testimonialUpdates=0;
  for(const asset of assets){
   for(const project of projects.data||[]){
    const coverRemoved=project.image===asset.url;
    const caseStudy=removeUrl(project.case_study,asset.url);
    const caseStudyChanged=JSON.stringify(caseStudy)!==JSON.stringify(project.case_study);
    if(!coverRemoved&&!caseStudyChanged)continue;
    let nextImage=project.image;
    let nextPublished=project.published;
    if(coverRemoved){
     const replacement=findUrls(caseStudy)[0];
     nextImage=replacement||'';
     if(!replacement)nextPublished=false;
    }
    const {error}=await db.from('projects').update({image:nextImage,case_study:caseStudy,published:nextPublished}).eq('id',project.id);
    if(error)return NextResponse.json({error:'Could not remove an image from project "'+project.title+'": '+error.message},{status:500});
    project.image=nextImage;project.case_study=caseStudy;project.published=nextPublished;projectUpdates++;
   }
   for(const setting of settings.data||[]){
    const content=removeUrl(setting.content,asset.url);
    if(JSON.stringify(content)===JSON.stringify(setting.content))continue;
    const {error}=await db.from('site_settings').update({content}).eq('id',setting.id);
    if(error)return NextResponse.json({error:'Could not remove an image from website settings: '+error.message},{status:500});
    setting.content=content;settingsUpdates++;
   }
   for(const testimonial of testimonials.data||[]){
    if(testimonial.photo!==asset.url)continue;
    const {error}=await db.from('testimonials').update({photo:null}).eq('id',testimonial.id);
    if(error)return NextResponse.json({error:'Could not remove a testimonial image: '+error.message},{status:500});
    testimonial.photo=null;testimonialUpdates++;
   }
  }
  for(let i=0;i<assets.length;i+=100){
   const {error}=await db.storage.from('portfolio').remove(assets.slice(i,i+100).map(a=>a.path));
   if(error)return NextResponse.json({error:'Website references were removed, but storage deletion failed: '+error.message},{status:500});
  }
  const {data:removed,error:deleteError}=await db.from('media_assets').delete().in('id',assets.map(a=>a.id)).select('id');
  if(deleteError)return NextResponse.json({error:'Website references were removed, but the Media Library records could not be deleted: '+deleteError.message},{status:500});
  const removedCount=(removed||[]).length;
  if(removedCount!==assets.length)return NextResponse.json({error:'Only '+removedCount+' of '+assets.length+' selected library records were removed. Refresh and try again.'},{status:500});
  return NextResponse.json({
   deleted:removedCount,storageDeleted:assets.length,projectUpdates,settingsUpdates,testimonialUpdates,
   message:removedCount+' image(s) deleted from the Media Library and removed from published website content. '+projectUpdates+' project record(s), '+settingsUpdates+' website setting(s), and '+testimonialUpdates+' testimonial image(s) updated.'
  });
 }catch(e){console.error('Media deletion failed',e instanceof Error?e.message:'unknown');return NextResponse.json({error:'Unexpected server error while deleting images.'},{status:500});}
}
