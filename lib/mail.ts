import {createClient} from '@supabase/supabase-js';
export function serviceDb(){return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SERVICE_ROLE_KEY!);}
export async function studioEmail(){
 const {data,error}=await serviceDb().from('site_settings').select('content').eq('id','studio').maybeSingle();
 if(error)throw Error('Could not read studio settings');
 const email=data?.content?.email;
 if(typeof email!=='string'||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Studio email is not configured');
 return email;
}
export async function sendMail(to:string,subject:string,text:string,replyTo:string){
 const key=process.env.RESEND_API_KEY,from=process.env.MAIL_FROM;
 if(!key||!from)throw Error('Email delivery is not configured');
 const res=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({from,to:[to],subject,text,reply_to:replyTo}),signal:AbortSignal.timeout(10000)});
 if(!res.ok)throw Error('Email provider rejected delivery ('+res.status+')');
}
