import type {MetadataRoute} from 'next';
const origin=(process.env.NEXT_PUBLIC_SITE_URL||'https://moses-creativehub.vercel.app').replace(/\/$/,'');
export default function robots():MetadataRoute.Robots{return {rules:{userAgent:'*',allow:'/',disallow:['/admin','/portal','/api/']},sitemap:origin+'/sitemap.xml',host:origin};}
