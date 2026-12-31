import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
export const dynamic='force-dynamic';
function database(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 return url&&key?createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}}):null;
}
export async function POST(req:Request){
 try{
  const origin=req.headers.get('origin');
  if(!origin||new URL(origin).host!==new URL(req.url).host)return NextResponse.json({error:'Forbidden'},{status:403});
  const db=database();if(!db)return NextResponse.json({error:'Not configured'},{status:503});
  // Never record authenticated traffic, including the studio owner.
  if(req.headers.get('authorization'))return NextResponse.json({ok:true,excluded:true});
  // Filter common automated clients before storing visitor events.
  const agent=req.headers.get('user-agent')||'';
  if(!agent||/bot|crawler|spider|slurp|bingpreview|facebookexternalhit|whatsapp|headless|lighthouse|pagespeed|curl|wget|python-requests|node-fetch|preview|monitor|uptime|vercel|google-inspectiontool/i.test(agent))
   return NextResponse.json({ok:true,excluded:true});
  const raw=await req.text();if(raw.length>1500)return NextResponse.json({error:'Too large'},{status:413});
  const {session,path,source}=JSON.parse(raw);
  if(typeof session!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(session)||typeof path!=='string'||!/^\/(?:portfolio(?:\/[a-zA-Z0-9_-]+)?|services|about|contact|start|whatsapp-click)?$/.test(path)||typeof source!=='string'||source.length>120)return NextResponse.json({error:'Invalid event'},{status:400});
  // Suppress rapid repeat loads of the same page within one browser session.
  // This is best-effort deduplication; concurrent requests may still overlap.
  if(path!=='/whatsapp-click'){
   const cutoff=new Date(Date.now()-30*60*1000).toISOString();
   const {data:recent,error:lookupError}=await db.from('site_analytics').select('id').eq('session_id',session).eq('path',path).gte('created_at',cutoff).limit(1);
   if(lookupError)return NextResponse.json({error:'Tracking unavailable'},{status:503});
   if(recent?.length)return NextResponse.json({ok:true,excluded:true});
  }
  const {error}=await db.from('site_analytics').insert({session_id:session,path,source});
  if(error)return NextResponse.json({error:'Tracking unavailable'},{status:503});
  return NextResponse.json({ok:true});
 }catch{return NextResponse.json({error:'Invalid request'},{status:400})}
}
export async function GET(req:Request){
 try{
  const db=database();if(!db)return NextResponse.json({error:'Analytics not configured'},{status:503});
  const token=req.headers.get('authorization')?.replace(/^Bearer /,'');
  if(!token)return NextResponse.json({error:'Unauthorized'},{status:401});
  const {data:{user},error:authError}=await db.auth.getUser(token);
  if(authError||!user)return NextResponse.json({error:'Unauthorized'},{status:401});
  const userDb=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{global:{headers:{Authorization:'Bearer '+token}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:admin,error:adminError}=await userDb.rpc('is_studio_admin');
  if(adminError||admin!==true)return NextResponse.json({error:'Forbidden'},{status:403});
  const days=Math.min(90,Math.max(1,Number(new URL(req.url).searchParams.get('days'))||30));
  const since=new Date();since.setUTCHours(0,0,0,0);since.setUTCDate(since.getUTCDate()-days+1);
  // Paginate to avoid the default 1,000-row API limit.
  const previousSince=new Date(since);previousSince.setUTCDate(previousSince.getUTCDate()-days);
  const {count:previousViews,error:previousError}=await db.from('site_analytics').select('id',{count:'exact',head:true}).gte('created_at',previousSince.toISOString()).lt('created_at',since.toISOString()).neq('path','/whatsapp-click');
  if(previousError)return NextResponse.json({error:'Unable to load previous traffic'},{status:503});
  const daily:Record<string,{views:number; sessions:Set<string>}>={},pages:Record<string,number>={},sources:Record<string,number>={};
  const sessions=new Set<string>();let total=0,whatsappClicks=0;const projects:Record<string,number>={};
  for(let offset=0;;offset+=1000){
   const {data,error}=await db.from('site_analytics').select('created_at,session_id,path,source').gte('created_at',since.toISOString()).order('id').range(offset,offset+999);
   if(error)return NextResponse.json({error:'Run the analytics SQL setup first.'},{status:503});
   for(const r of data||[]){if(r.path==='/whatsapp-click'){whatsappClicks++;continue;}if(r.path.startsWith('/portfolio/'))projects[r.path]=(projects[r.path]||0)+1;const day=r.created_at.slice(0,10);daily[day]??={views:0,sessions:new Set()};daily[day].views++;daily[day].sessions.add(r.session_id);sessions.add(r.session_id);pages[r.path]=(pages[r.path]||0)+1;sources[r.source]=(sources[r.source]||0)+1;total++;}
   if(!data||data.length<1000)break;
  }
  return NextResponse.json({total,whatsappClicks,projects,previousViews:previousViews||0,visitors:sessions.size,daily:Object.entries(daily).map(([date,v])=>({date,views:v.views,visitors:v.sessions.size})),pages,sources},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'Unable to load analytics'},{status:500})}
}

export async function DELETE(req:Request){
 try{
  const origin=req.headers.get('origin');
  if(!origin||new URL(origin).host!==new URL(req.url).host)return NextResponse.json({error:'Forbidden'},{status:403});
  const db=database();if(!db)return NextResponse.json({error:'Analytics not configured'},{status:503});
  const token=req.headers.get('authorization')?.replace(/^Bearer /,'');
  if(!token)return NextResponse.json({error:'Unauthorized'},{status:401});
  const {data:{user},error:authError}=await db.auth.getUser(token);
  if(authError||!user)return NextResponse.json({error:'Unauthorized'},{status:401});
  const userDb=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{global:{headers:{Authorization:'Bearer '+token}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:admin,error:adminError}=await userDb.rpc('is_studio_admin');
  if(adminError||admin!==true)return NextResponse.json({error:'Forbidden'},{status:403});
  const {error}=await db.from('site_analytics').delete().not('id','is',null);
  if(error)return NextResponse.json({error:'Unable to reset analytics'},{status:503});
  return NextResponse.json({ok:true});
 }catch{return NextResponse.json({error:'Unable to reset analytics'},{status:500})}
}
