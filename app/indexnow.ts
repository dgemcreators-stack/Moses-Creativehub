import {db} from '../lib/db';
// Best-effort notification after a successful admin content change.
export async function notifyIndexNow(id:string):Promise<boolean>{
 if(!db)return false;
 try{
  const {data}=await db.auth.getSession();const token=data.session?.access_token;
  if(!token)return false;
  const r=await fetch('/api/indexnow',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({id})});
  return r.ok;
 }catch{return false}
}
