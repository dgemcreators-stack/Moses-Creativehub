import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
const names:Record<string,string>={portfolio:'Selected Work',services:'Services',about:'About the Studio',contact:'Contact',start:'Start a Project',portal:'Client Portal',admin:'Studio Admin'};
export async function generateMetadata({params}:{params:Promise<{path:string[]}>}):Promise<Metadata>{const {path}=await params;const title=names[path[0]];return {title:title?title+' | Moses Creativehub':'Page not found',robots:path[0]==='admin'||path[0]==='portal'?{index:false,follow:false}:undefined}}
export default async function Layout({children,params}:{children:React.ReactNode;params:Promise<{path:string[]}>}){const {path}=await params;if(!names[path[0]]||path.length>1&&path[0]!=='portfolio'||path.length>2)notFound();return children}
