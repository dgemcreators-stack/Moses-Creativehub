import Studio from '../studio';
export default async function Page({params}:{params:Promise<{path:string[]}>}){const p=await params;return <Studio path={p.path}/>}
