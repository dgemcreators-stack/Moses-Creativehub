import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function DELETE(req:Request){
 try{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL, anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, service=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!anon||!service)return NextResponse.json({error:'Server configuration missing. Check Supabase environment variables.'},{status:503});
 const token=req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
 if(!token)return NextResponse.json({error:'Please sign in again.'},{status:401});
 const userDb=createClient(url,anon,{global:{headers:{Authorization:'Bearer '+token}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await userDb.auth.getUser(token);
 if(error||!user)return NextResponse.json({error:'Session expired. Sign in again.'},{status:401});
 const {data:admin,error:adminError}=await userDb.rpc('is_studio_admin');
 if(adminError||admin!==true)return NextResponse.json({error:'Administrator permission required.'},{status:403});
 const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const {error:deleteError}=await db.from('enquiries').delete().not('id','is',null);
 if(deleteError){console.error('Enquiry reset failed',deleteError.code,deleteError.message);return NextResponse.json({error:'Database could not clear enquiries ('+(deleteError.code||'unknown')+').'},{status:503});}
 const {count,error:checkError}=await db.from('enquiries').select('id',{count:'exact',head:true});
 if(checkError||count===null)return NextResponse.json({error:'Could not verify enquiry deletion.'},{status:503});
 if(count>0)return NextResponse.json({error:'Some enquiries remain. Please retry.'},{status:409});
 return NextResponse.json({ok:true,remaining:count});
 }catch(e){console.error('Enquiry reset error',e instanceof Error?e.message:'unknown');return NextResponse.json({error:'Unable to clear enquiries. Server error.'},{status:500});}
}
