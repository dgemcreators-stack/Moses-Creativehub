import {studioEmail,sendMail} from '../../../lib/mail';
import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
export const runtime='nodejs';
export async function POST(req:Request){
 try{
  const body=await req.json();
  if(!body?.details||typeof body.details!=='object'||Array.isArray(body.details))return NextResponse.json({error:'Invalid enquiry'}, {status:400});
  const allowed=['Full name','Business or brand name','Email address','Phone number','Service required','Project description','Target audience','Project goals','Preferred deadline','Budget range','Additional requirements'];
  const details:Record<string,string>={};
  for(const key of allowed){const value=body.details[key];if(value!==undefined&&(typeof value!=='string'||value.length>4000))return NextResponse.json({error:'Invalid field.'},{status:400});if(typeof value==='string')details[key]=value.trim();}
  for(const key of ['Full name','Business or brand name','Email address','Service required','Project description','Target audience','Project goals','Preferred deadline','Budget range'])if(!details[key])return NextResponse.json({error:'Missing required information.'},{status:400});
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details['Email address']))return NextResponse.json({error:'Invalid email.'},{status:400});
  const token=typeof body.token==='string'?body.token:'';
  if(!process.env.TURNSTILE_SECRET_KEY)return NextResponse.json({error:'Server verification key is missing. Please contact the administrator.'},{status:503});
  if(!token||token.length>2048)return NextResponse.json({error:'Please complete the verification challenge before submitting.'},{status:400});
  const verify=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},signal:AbortSignal.timeout(10000),body:new URLSearchParams({secret:process.env.TURNSTILE_SECRET_KEY.trim(),response:token})});
  if(!verify.ok)return NextResponse.json({error:'Verification service unavailable. Please retry.'},{status:503});
  const verdict=await verify.json();
  if(verdict.success!==true){
   const codes=Array.isArray(verdict['error-codes'])?verdict['error-codes']:[];
   console.error('Turnstile verification rejected',codes);
   if(codes.includes('invalid-input-secret')||codes.includes('missing-input-secret'))return NextResponse.json({error:'Verification configuration error. Please contact the administrator.'},{status:503});
   if(codes.includes('timeout-or-duplicate'))return NextResponse.json({error:'Verification expired. Refresh the page and try again.'},{status:400});
   return NextResponse.json({error:'Verification rejected. Please refresh and try again.'},{status:400});
  }
  const hosts=(process.env.TURNSTILE_HOSTNAMES||'moses-creativehub.vercel.app').split(',').map(h=>h.trim()).filter(Boolean);
  if(verdict.action!=='enquiry'||!hosts.includes(verdict.hostname))return NextResponse.json({error:'Verification origin or action mismatch.'},{status:400});
  if(!process.env.NEXT_PUBLIC_SUPABASE_URL||!process.env.SUPABASE_SERVICE_ROLE_KEY)return NextResponse.json({error:'Enquiry storage is not configured.'},{status:503});
  const supabase=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY);
  const {error}=await supabase.from('enquiries').insert({details});if(error){console.error('Enquiry storage error',error.code,error.message);return NextResponse.json({error:'Enquiry storage failed. Please contact the administrator.'},{status:500});}
  try{const to=await studioEmail();await sendMail(to,'New design enquiry — Moses Creativehub',Object.entries(details).map(([k,v])=>k+': '+v).join('\n'),details['Email address']);}catch(e){console.error('Enquiry notification failed',e instanceof Error?e.message:'Unknown error');}
  return NextResponse.json({ok:true});
 }catch(e){console.error('Enquiry processing error',e instanceof Error?e.message:'Unexpected error');return NextResponse.json({error:'Unable to process enquiry. Please try again later.'},{status:500})}

}

// Redeploy to load updated Turnstile environment variables.

// Refresh deployment after environment configuration.

// Trigger production deployment for enquiry verification update.
