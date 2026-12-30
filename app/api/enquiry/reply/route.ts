import {NextResponse} from 'next/server';
import {serviceDb,studioEmail,sendMail} from '../../../../lib/mail';
export const runtime='nodejs';
export async function POST(req:Request){
 try{
 const token=req.headers.get('authorization')?.replace(/^Bearer /,'');
 if(!token)return NextResponse.json({error:'Sign in required.'},{status:401});
 const db=serviceDb();const {data:{user},error:authError}=await db.auth.getUser(token);
 if(authError||!user)return NextResponse.json({error:'Sign in required.'},{status:401});
 const {data:admin,error:adminError}=await db.from('admins').select('user_id').eq('user_id',user.id).maybeSingle();
 if(adminError||!admin)return NextResponse.json({error:'Administrator access required.'},{status:403});
 const body=await req.json();if(typeof body.id!=='string'||typeof body.message!=='string'||!body.message.trim()||body.message.length>10000)return NextResponse.json({error:'Invalid reply.'},{status:400});
 const {data:enquiry,error}=await db.from('enquiries').select('details').eq('id',body.id).single();
 const to=enquiry?.details?.['Email address'];
 if(error||typeof to!=='string'||!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(to))return NextResponse.json({error:'Client email not found.'},{status:400});
 const from=await studioEmail();await sendMail(to,'Re: Your design enquiry — Moses Creativehub',body.message.trim(),from);
 return NextResponse.json({ok:true});
 }catch(e){console.error('Reply failed',e instanceof Error?e.message:'Unknown error');return NextResponse.json({error:'Email could not be sent. Check email configuration.'},{status:503});}
}
