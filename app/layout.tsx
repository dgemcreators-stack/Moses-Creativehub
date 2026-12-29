import './style.css';
import type {Metadata} from 'next';
export const metadata:Metadata={title:'Moses Creativehub | Strategic Creative Studio',description:'Strategic visual experiences for businesses, founders and brands ready to make an impact.'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
