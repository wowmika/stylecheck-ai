'use client';
import {Analyze} from '@/components/Analyze';
import {BeforeAfterComparison} from '@/components/BeforeAfterComparison';
import {useStudio} from '@/components/Studio';
import {Empty} from '@/components/Results';
export default function Page(){
  const {look,comparison}=useStudio();
  return <main>{!look?<Empty/>:comparison?<BeforeAfterComparison before={look} notes={comparison}/>:<Analyze before={look}/>}</main>;
}
