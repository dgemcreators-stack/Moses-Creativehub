import {createClient} from '@supabase/supabase-js';
export const db = process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) : null;
export type Project={id:string;title:string;category:string;description:string;image:string;featured:boolean;published:boolean;sort_order:number;created_at:string};
export const categories=['Brand Identity','Logo Design','Graphic Design','Social Media Design','Advertising Design','Campaign Design','Editorial Design','Church & Ministry Design','Digital Design','Print Design','Creative Direction'];
export const services=['Brand Identity Design','Logo Design','Graphic Design','Social Media Design','Advertising & Campaign Design','Creative Direction','Print & Editorial Design','Church & Ministry Design','Digital Visual Design','Personal Branding'];
