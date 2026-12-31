import './style.css';
import type {Metadata} from 'next';
import {createClient} from '@supabase/supabase-js';
export async function generateMetadata():Promise<Metadata>{
 let s:Record<string,string>={};
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(url&&key){try{const db=createClient(url,key);const {data}=await db.from('site_settings').select('content').eq('id','studio').maybeSingle();s=data?.content||{};}catch{}}
 const title=s.seoTitle||'Moses Creativehub | Brand Identity & Graphic Design in Nigeria';
 const description=s.seoDescription||'Moses Creativehub is a strategic creative studio in Nigeria offering brand identity, logo design, graphic design and visual communication for businesses, founders and ministries.';
 const origin=process.env.NEXT_PUBLIC_SITE_URL||'https://moses-creativehub.vercel.app';
 return {metadataBase:new URL(origin),title,description,keywords:['Moses Creativehub','creative studio Nigeria','graphic design','brand identity design','logo design','creative direction','visual communication'],robots:{index:true,follow:true},openGraph:{title,description,type:'website',siteName:'Moses Creativehub',url:origin},twitter:{card:'summary_large_image',title,description}};
}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><head><meta name="msvalidate.01" content="6CD86DCF570ADC6EFF55CCDD0CE955C8" /></head><body><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({"@context":"https://schema.org","@type":"ProfessionalService",name:"Moses Creativehub",url:(process.env.NEXT_PUBLIC_SITE_URL||"https://moses-creativehub.vercel.app").replace(/\/$/,""),description:"Strategic creative studio providing brand identity, graphic design and visual communication for businesses and brands in Nigeria.",areaServed:{"@type":"Country",name:"Nigeria"},serviceType:["Brand Identity Design","Logo Design","Graphic Design","Creative Direction","Social Media Design"]}).replace(/</g,"\\u003c")}}/>{children}</body></html>}
