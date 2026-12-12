import './globals.css';
import {analysisMode,guestQuota} from '@/lib/ai/mode';
import '@fontsource-variable/inter/latin.css';
import '@fontsource-variable/playfair-display/latin.css';
import '@fontsource-variable/playfair-display/latin-italic.css';
import { Studio } from '@/components/Studio';
export const metadata={title:'StyleCheck AI • Personal style studio',description:'Explore the details of a look, try styling suggestions and compare two photos.'};
export const dynamic='force-dynamic';
export default function Layout({children}:{children:React.ReactNode}){
  const demo=analysisMode()==='mock';
  return <html lang="en">
    <body><Studio demo={demo} quota={guestQuota()}>{children}</Studio></body>
  </html>;
}
