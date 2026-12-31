import {ImageResponse} from 'next/og';
export const alt='Moses Creativehub — Strategic Creative Studio';
export const size={width:1200,height:630};
export const contentType='image/png';
export default function Image(){return new ImageResponse(<div style={{width:'100%',height:'100%',display:'flex',flexDirection:'column',justifyContent:'space-between',padding:'65px 76px',background:'linear-gradient(135deg,#890B03 0%,#5B0C09 48%,#2C0F0D 100%)',color:'#F5F5F2',fontFamily:'sans-serif'}}><div style={{display:'flex',fontSize:24,letterSpacing:4}}>INDEPENDENT CREATIVE STUDIO</div><div style={{display:'flex',flexDirection:'column',fontSize:82,fontWeight:800,lineHeight:1.02}}><span>MOSES</span><span>CREATIVEHUB</span></div><div style={{display:'flex',fontSize:25,letterSpacing:2}}>CREATIVE INTELLIGENCE. STRATEGIC DESIGN.</div></div>,size);}
