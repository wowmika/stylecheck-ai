import './globals.css';
import { Inter, Playfair_Display } from 'next/font/google';
import { Studio } from '@/components/Studio';
const display=Playfair_Display({subsets:['latin'],variable:'--display',style:['normal','italic'],weight:['400','500']});
const body=Inter({subsets:['latin'],variable:'--body'});
export const metadata={title:'StyleCheck AI • Personal style studio',description:'Explore the details of a look, try styling suggestions and compare two photos.'};
export const dynamic='force-dynamic';
export default function Layout({children}:{children:React.ReactNode}){
  const demo=process.env.MOCK_AI_RESPONSES==='true'||(!process.env.OPENAI_API_KEY && process.env.MOCK_AI_RESPONSES!=='false');
  return <html lang="en" className={display.variable+' '+body.variable}>
    <body><Studio demo={demo}>{children}</Studio></body>
  </html>;
}
