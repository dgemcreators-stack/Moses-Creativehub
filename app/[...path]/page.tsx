import Studio from '../studio';
import type {Metadata} from 'next';
type Props={params:Promise<{path:string[]}>};
const pages:Record<string,[string,string]>={
 portfolio:['Portfolio','Explore selected brand identities, graphic design and creative campaigns by Moses Creativehub.'],
 services:['Creative Services','Explore strategic design and visual communication services for businesses and brands.'],
 about:['About the Studio','Discover the mission and creative philosophy of Moses Creativehub.'],
 contact:['Contact','Get in touch with Moses Creativehub about your next creative project.'],
 start:['Start a Project','Tell us about your project and submit a creative enquiry.']
};
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {path}=await params;const page=pages[path[0]];
 if(!page)return {title:'Private workspace | Moses Creativehub',robots:{index:false,follow:false}};
 return {title:page[0]+' | Moses Creativehub',description:page[1],openGraph:{title:page[0]+' | Moses Creativehub',description:page[1],siteName:'Moses Creativehub',type:'website'}};
}
export default async function Page({params}:Props){const p=await params;return <Studio path={p.path}/>}
