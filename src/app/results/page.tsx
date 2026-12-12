'use client';
import {useStudio} from '@/components/Studio';
import {Empty,Results} from '@/components/Results';
export default function Page(){
  const {look}=useStudio();
  return <main>{look?<Results look={look}/>:<Empty/>}</main>;
}
