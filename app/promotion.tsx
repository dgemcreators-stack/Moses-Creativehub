"use client";
import {useState} from 'react';
export default function Promotion(){
 const [status,S]=useState('');
 const origin='https://moses-creativehub.vercel.app';
 const channels=[['Instagram','instagram'],['LinkedIn','linkedin'],['X','x'],['WhatsApp','whatsapp']];
 async function copy(url:string){try{await navigator.clipboard.writeText(url);S('Link copied.')}catch{S('Select and copy the link below.');}}
 return <section className="section inner"><small>STUDIO ADMIN / GROWTH</small><h2>Website promotion</h2><p>Copy a channel-specific link when sharing your website. Visits from these links can be attributed in Analytics.</p>
 {channels.map(([name,slug])=>{const url=origin+'/?utm_source='+slug+'&utm_medium=social';return <div key={slug} style={{marginBottom:20}}><h3>{name}</h3><input aria-label={name+' campaign link'} readOnly value={url} style={{width:'100%'}} onFocus={e=>e.target.select()}/><button onClick={()=>void copy(url)}>Copy link</button></div>})}
 <p role="status">{status}</p><p>Share these links in your social posts or profile. Instagram captions do not usually support clickable links; use your bio or a story link.</p></section>
}
