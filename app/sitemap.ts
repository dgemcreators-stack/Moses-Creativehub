import type {MetadataRoute} from 'next';
import {createClient} from '@supabase/supabase-js';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const origin=(process.env.NEXT_PUBLIC_SITE_URL||'https://moses-creativehub.vercel.app').replace(/\/$/,'');
 if(!origin||!/^https:\/\//.test(origin))return [];
 const pages=['','/portfolio','/services','/about','/contact','/start'];
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(url&&key){try{const db=createClient(url,key);const {data}=await db.from('projects').select('id').eq('published',true);for(const p of data||[])pages.push('/portfolio/'+encodeURIComponent(p.id));}catch{}}
 return pages.map(p=>({url:origin+p}));
}
