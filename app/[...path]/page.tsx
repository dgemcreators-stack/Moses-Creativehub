import Studio from '../studio';
import type {Metadata} from 'next';
import {createClient} from '@supabase/supabase-js';
const origin=(process.env.NEXT_PUBLIC_SITE_URL||'https://moses-creativehub.vercel.app').replace(/\/$/,'');
async function project(id:string){const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;if(!url||!key)return null;try{const {data}=await createClient(url,key).from('projects').select('*').eq('id',id).eq('published',true).maybeSingle();return data;}catch{return null;}}
const clean=(s:string)=>s.replace(/<[^>]*>/g,'').trim().slice(0,300);
type Props={params:Promise<{path:string[]}>};
const pages:Record<string,[string,string]>={
 portfolio:['Portfolio','Explore selected brand identities, graphic design and creative campaigns by Moses Creativehub.'],
 services:['Creative Services','Explore strategic design and visual communication services for businesses and brands.'],
 about:['About the Studio','Discover the mission and creative philosophy of Moses Creativehub.'],
 contact:['Contact','Get in touch with Moses Creativehub about your next creative project.'],
 start:['Start a Project','Tell us about your project and submit a creative enquiry.']
};
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {path}=await params;
 if(path[0]==='portfolio'&&path[1]){const p=await project(path[1]);if(!p)return {title:'Project not found',robots:{index:false,follow:false}};const title=p.title+' | Moses Creativehub';const description=clean(p.description||p.category+' project by Moses Creativehub, a strategic creative studio in Nigeria.');const url=origin+'/portfolio/'+encodeURIComponent(p.id);return {title,description,alternates:{canonical:url},openGraph:{title,description,url,type:'article',siteName:'Moses Creativehub',...(p.image?{images:[{url:p.image,alt:p.title+' – '+p.category}]}:{})},twitter:{card:'summary_large_image',title,description,...(p.image?{images:[p.image]}:{})}};}
 const page=pages[path[0]];
 if(!page)return {title:'Private workspace | Moses Creativehub',robots:{index:false,follow:false}};
 return {title:page[0]+' | Moses Creativehub',description:page[1],alternates:{canonical:origin+'/'+path[0]},openGraph:{title:page[0]+' | Moses Creativehub',description:page[1],siteName:'Moses Creativehub',type:'website'}};
}
export default async function Page({params}:Props){const p=await params;const item=p.path[0]==='portfolio'&&p.path[1]?await project(p.path[1]):null;return <Studio path={p.path} initialProject={item}/>}
