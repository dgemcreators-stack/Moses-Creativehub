"use client";
import {useState} from 'react';
const origin='https://moses-creativehub.vercel.app';
const channels=[
 {name:'Instagram',slug:'instagram',tip:'Add the link to your bio or a Story link sticker.',copy:'Your brand deserves more than a beautiful design. It needs a visual identity that communicates clearly. Explore our creative work and discover how we can help your business stand out.\n\nExplore the portfolio via the link in bio.\n#MosesCreativehub #BrandIdentity #GraphicDesignNigeria'},
 {name:'LinkedIn',slug:'linkedin',tip:'Include the link in your post and share a relevant project image.',copy:'Strong visual communication can help a business express its value. At Moses Creativehub, we combine strategy and design to create purposeful visual identities for businesses, founders and organisations.\n\nExplore our work and get in touch about your next project:'},
 {name:'X',slug:'x',tip:'Keep the post concise and include the tracked link.',copy:'Design should communicate, not just decorate. Explore strategic brand identity and graphic design at Moses Creativehub:'},
 {name:'WhatsApp',slug:'whatsapp',tip:'Share on your Status or send personally to relevant contacts.',copy:'Our creative portfolio is live! Explore our design work and contact Moses Creativehub for your next branding or graphic design project:'}
];
export default function Promotion(){
 const [status,S]=useState('');
 async function copy(value:string){try{await navigator.clipboard.writeText(value);S('Copied.')}catch{S('Copy the text manually from the field.');}}
 return <section className="section inner"><small>STUDIO ADMIN / GROWTH</small><h2>Website promotion</h2><p>Share genuine, relevant content with your audience. These links identify the platform in Analytics; they do not guarantee search rankings.</p>
 <p role="status">{status}</p>
 {channels.map(c=>{const url=origin+'/?utm_source='+c.slug+'&utm_medium=social&utm_campaign=studio_launch';const post=c.copy+(c.slug==='instagram'?'':'\n'+url);return <div key={c.slug} style={{marginBottom:32}}><h3>{c.name}</h3><p>{c.tip}</p><label>Tracking link<input aria-label={c.name+' campaign link'} readOnly value={url} style={{width:'100%'}} onFocus={e=>e.target.select()}/></label><button onClick={()=>void copy(url)}>Copy link</button><label style={{display:'block',marginTop:12}}>Launch post<textarea aria-label={c.name+' launch post'} readOnly value={post} rows={6} style={{width:'100%'}} onFocus={e=>e.target.select()}/></label><button onClick={()=>void copy(post)}>Copy launch post</button></div>})}
 <h3>Organic search checklist</h3><p>Keep project titles and descriptions specific, add original work regularly, and check Google Search Console for indexing and search queries. Share useful project stories rather than buying traffic.</p>
 </section>
}
