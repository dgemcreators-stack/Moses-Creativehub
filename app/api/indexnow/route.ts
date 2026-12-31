import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const host='moses-creativehub.vercel.app';
const key='a7e1b8c9d2034f6a95b12e8d7c4036fa';
export async function POST(req:Request){
 try{
  const token=req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL, anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if(!token||!url||!anon)return NextResponse.json({error:'Unauthorized'},{status:401});
  const db=createClient(url,anon,{global:{headers:{Authorization:'Bearer '+token}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error:authError}=await db.auth.getUser(token);
  if(authError||!user)return NextResponse.json({error:'Unauthorized'},{status:401});
  const {data:admin,error}=await db.rpc('is_studio_admin');
  if(error||admin!==true)return NextResponse.json({error:'Forbidden'},{status:403});
  const raw=await req.text();if(raw.length>500)return NextResponse.json({error:'Invalid request'},{status:400});
  const body=JSON.parse(raw);
  let ids:string[]=[];
  if(body.all===true){
   const {data,error:e}=await db.from('projects').select('id').eq('published',true).limit(10000);
   if(e)throw e;ids=(data||[]).map(p=>String(p.id));
  }else{
   if(typeof body.id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(body.id))return NextResponse.json({error:'Invalid project'},{status:400});
   ids=[body.id];
  }
  const origin='https://'+host;
  const urls=[origin+'/',origin+'/portfolio',...ids.filter(id=>/^[a-zA-Z0-9_-]{1,100}$/.test(id)).map(id=>origin+'/portfolio/'+encodeURIComponent(id))];
  let status=0,ok=false;
  try{
   const response=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'Content-Type':'application/json; charset=utf-8'},body:JSON.stringify({host,key,urlList:urls}),signal:AbortSignal.timeout(10000),cache:'no-store'});
   status=response.status;ok=response.ok;
  }catch{}
  const {error:logError}=await db.from('indexnow_logs').insert({success:ok,http_status:status||null,url_count:urls.length,project_id:body.all===true?null:body.id});
  if(logError)return NextResponse.json({error:'Notification attempted, but history could not be saved. Run the IndexNow SQL setup.',status},{status:503});
  if(!ok)return NextResponse.json({error:'IndexNow notification failed',status},{status:502});
  return NextResponse.json({ok:true,status,urlCount:urls.length});
 }catch{return NextResponse.json({error:'IndexNow notification unavailable'},{status:503})}
}
