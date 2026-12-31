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
  if(typeof body.id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(body.id))return NextResponse.json({error:'Invalid project'},{status:400});
  // Only an administrator may notify the fixed host. Also supports removed projects.
  const origin='https://'+host;
  const response=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'Content-Type':'application/json; charset=utf-8'},body:JSON.stringify({host,key,urlList:[origin+'/',origin+'/portfolio',origin+'/portfolio/'+encodeURIComponent(body.id)]}),signal:AbortSignal.timeout(10000),cache:'no-store'});
  if(!response.ok){console.error('IndexNow rejected',response.status);return NextResponse.json({error:'IndexNow notification failed',status:response.status},{status:502})}
  return NextResponse.json({ok:true,status:response.status});
 }catch{ return NextResponse.json({error:'IndexNow notification unavailable'},{status:503}) }
}
