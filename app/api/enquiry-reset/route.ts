import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
export const runtime='nodejs';
export async function DELETE(req:Request){
 try{
 const origin=req.headers.get('origin');
 if(!origin||new URL(origin).host!==new URL(req.url).host)return NextResponse.json({error:'Forbidden'},{status:403});
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL, anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, service=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!anon||!service)return NextResponse.json({error:'Storage unavailable'},{status:503});
 const token=req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
 if(!token)return NextResponse.json({error:'Unauthorized'},{status:401});
 const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await db.auth.getUser(token);
 if(error||!user)return NextResponse.json({error:'Unauthorized'},{status:401});
 const userDb=createClient(url,anon,{global:{headers:{Authorization:'Bearer '+token}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data:admin,error:adminError}=await userDb.rpc('is_studio_admin');
 if(adminError||admin!==true)return NextResponse.json({error:'Forbidden'},{status:403});
 const {error:deleteError}=await db.from('enquiries').delete().not('id','is',null);
 if(deleteError)return NextResponse.json({error:'Unable to clear enquiries'},{status:503});
 return NextResponse.json({ok:true});
 }catch{return NextResponse.json({error:'Unable to clear enquiries'},{status:500});}
}
