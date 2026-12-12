import {Analyze} from '@/components/Analyze';
export default async function Page({searchParams}:{searchParams:Promise<{sample?:string}>}){
  const sample=(await searchParams).sample==='1';
  return <main><Analyze key={String(sample)} sample={sample}/></main>;
}
