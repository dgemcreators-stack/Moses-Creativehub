"use client";
import {useEffect,useState} from 'react';
import {db} from '../lib/db';
export function VisitorTracker({path}:{path:string}){
 useEffect(()=>{
  if(path==="/admin"||path.startsWith("/admin/")){try{localStorage.setItem("mc_exclude_owner","1")}catch{};return}
  try{if(localStorage.getItem("mc_exclude_owner")==="1")return}catch{}
  if(!db||!/^\/(?:portfolio(?:\/[a-zA-Z0-9_-]+)?|services|about|contact|start)?$/.test(path))return;
  let active=true;
  db.auth.getSession().then(({data})=>{
   if(!active||data.session)return; // Exclude signed-in studio and client activity.
   try{
    let session=sessionStorage.getItem('mc_visit');
    if(!session){session=crypto.randomUUID();sessionStorage.setItem('mc_visit',session)}
    let source='Direct';
    const campaign=new URLSearchParams(window.location.search).get('utm_source')?.toLowerCase();
    const allowed:Record<string,string>={instagram:'Instagram',linkedin:'LinkedIn',x:'X',whatsapp:'WhatsApp'};
    if(document.referrer){try{const u=new URL(document.referrer);if(u.hostname!==location.hostname)source=u.hostname.slice(0,120)}catch{}}
    if(campaign&&Object.prototype.hasOwnProperty.call(allowed,campaign))source=allowed[campaign];
    const key='mc_last_view';if(sessionStorage.getItem(key)===path)return;
    sessionStorage.setItem(key,path);
    void fetch('/api/analytics',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({session,path,source}),keepalive:true}).catch(()=>{});
   }catch{}
  });
  return()=>{active=false};
 },[path]);
 useEffect(()=>{
  if(!db)return;
  try{if(localStorage.getItem("mc_exclude_owner")==="1")return}catch{}
  const onClick=(e:MouseEvent)=>{
   const link=(e.target as Element)?.closest?.('a[href]');
   if(!link)return;
   let url:URL;try{url=new URL(link.getAttribute('href')||'',location.href)}catch{return}
   if(!['wa.me','api.whatsapp.com','web.whatsapp.com'].includes(url.hostname))return;
   const client=db;if(!client)return;
   void client.auth.getSession().then(({data})=>{
    if(data.session)return;
    try{const session=sessionStorage.getItem('mc_visit');if(!session)return;
     void fetch('/api/analytics',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({session,path:'/whatsapp-click',source:'WhatsApp click'}),keepalive:true}).catch(()=>{});
    }catch{}
   });
  };
  document.addEventListener('click',onClick);return()=>document.removeEventListener('click',onClick);
 },[]);
 return null;
}
type Report={whatsappClicks:number;projects:Record<string,number>;total:number;previousViews:number;visitors:number;daily:{date:string;views:number;visitors:number}[];pages:Record<string,number>;sources:Record<string,number>};
export function Analytics(){
 const [resetting,Z]=useState(false),[notice,N]=useState('');
 const [days,D]=useState(7),[report,R]=useState<Report|null>(null),[error,E]=useState(''),[loading,L]=useState(true),[refresh,F]=useState(0);
 useEffect(()=>{let live=true;L(true);E('');R(null);
  async function load(){try{
   const {data}=await db!.auth.getSession();if(!data.session)throw new Error('Sign in to view analytics.');
   const res=await fetch('/api/analytics?days='+days,{headers:{Authorization:'Bearer '+data.session.access_token},cache:'no-store'});
   const json=await res.json();if(!res.ok)throw new Error(json.error||'Unable to load analytics');
   if(live)R(json);
  }catch(e){if(live)E(e instanceof Error?e.message:'Unable to load analytics')}finally{if(live)L(false)}}
  if(db)void load();else{E('Analytics connection unavailable.');L(false)}return()=>{live=false};
 },[days,refresh]);
 useEffect(()=>{const timer=setInterval(()=>F(v=>v+1),60000);return()=>clearInterval(timer)},[]);
 const rank=(items:Record<string,number>)=>Object.entries(items).sort((a,b)=>b[1]-a[1]).map(([name,count])=><p key={name} style={{display:'flex',justifyContent:'space-between',gap:12}}><span>{name}</span><b>{count}</b></p>);
 return <section className="section inner"><small>STUDIO ADMIN / INSIGHTS</small><h2>Website Analytics</h2>
 <p>Live website traffic. Counts start when tracking is enabled; signed-in visits are excluded. Dates are UTC.</p>
 <p><button disabled={resetting} onClick={async()=>{
  if(!confirm('Permanently delete all recorded analytics views and clicks? This cannot be undone.'))return;
  Z(true);N('');try{
   const {data}=await db!.auth.getSession();if(!data.session)throw new Error('Sign in again.');
   const res=await fetch('/api/analytics',{method:'DELETE',headers:{Authorization:'Bearer '+data.session.access_token}});
   const json=await res.json();if(!res.ok)throw new Error(json.error||'Reset failed');
   N('Analytics reset successfully. New visits will be counted from now.');F(v=>v+1);
  }catch(e){N(e instanceof Error?e.message:'Reset failed')}finally{Z(false)}
 }}> {resetting?'Resetting…':'Reset all analytics to zero'} </button></p>
 {notice&&<p role="status">{notice}</p>}
 <div className="actions"><select value={days} onChange={e=>D(Number(e.target.value))} aria-label="Analytics period"><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option></select><button className="dark" onClick={()=>F(v=>v+1)}>Refresh</button></div>
 {loading?<p>Loading analytics…</p>:error?<p role="alert">{error}</p>:report&&<>
 <div className="process"><div><small>PAGE VIEWS</small><h3>{report.total}</h3></div><div><small>ESTIMATED SESSIONS</small><h3>{report.visitors}</h3></div></div>
 <div className="process"><div><small>WHATSAPP CLICKS</small><h3>{report.whatsappClicks||0}</h3></div></div>
 <h3>Most viewed portfolio projects</h3>{Object.keys(report.projects||{}).length?rank(report.projects):<p>No project views recorded yet.</p>}
 <h3>Traffic growth</h3><p>{report.previousViews>0 ? ((report.total-report.previousViews)/report.previousViews*100).toFixed(1)+'% change in views versus the previous '+days+' days.' : 'No previous-period views to compare yet.'}</p>
 <h3>Daily traffic</h3><table style={{width:'100%',textAlign:'left'}}><thead><tr><th>Date (UTC)</th><th>Views</th><th>Sessions</th></tr></thead><tbody>{Array.from({length:days},(_,i)=>{const d=new Date();d.setUTCDate(d.getUTCDate()-i);const date=d.toISOString().slice(0,10);const row=report.daily.find(r=>r.date===date);return <tr key={date}><td>{date}</td><td>{row?.views||0}</td><td>{row?.visitors||0}</td></tr>})}</tbody></table>
 <h3>How people found the website</h3>{Object.keys(report.sources).length?rank(report.sources):<p>No visits recorded yet.</p>}
 <h3>Most viewed pages</h3>{Object.keys(report.pages).length?rank(report.pages):<p>No views recorded yet.</p>}
 </>}</section>;
}
