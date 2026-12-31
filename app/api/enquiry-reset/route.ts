import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
export const runtime='nodejs';
export async function DELETE(req:Request){
 try {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL, anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!anon)return NextResponse.json({error:'Supabase configuration missing.'},{status:503});
  const token=req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if(!token)return NextResponse.json({error:'Please sign in again.'},{status:401});
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error:authError}=await auth.auth.getUser(token);
  if(authError||!user)return NextResponse.json({error:'Session expired. Sign in again.'},{status:401});
  const userDb=createClient(url,anon,{global:{headers:{Authorization:'Bearer '+token}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:admin,error:adminError}=await userDb.rpc('is_studio_admin');
  if(adminError||admin!==true)return NextResponse.json({error:'Administrator access could not be verified.'},{status:403});
  const db=service?createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}}):userDb;
  const {error}=await db.from('enquiries').delete().not('id','is',null);
  if(error){console.error('Enquiry reset failed',error.code,error.message);return NextResponse.json({error:'Database deletion failed ('+(error.code||'unknown')+'). Check Supabase permissions.'},{status:503});}
  const {count,error:countError}=await db.from('enquiries').select('id',{count:'exact',head:true});
  if(countError||count!==0)return NextResponse.json({error:'Could not verify that all enquiries were cleared.'},{status:503});
  return NextResponse.json({ok:true});
 }catch(e){console.error('Enquiry reset error',e instanceof Error?e.message:'unknown');return NextResponse.json({error:'Unable to clear enquiries. Please sign in again and retry.'},{status:500});}
}
