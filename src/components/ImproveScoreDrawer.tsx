import {useRef} from 'react';
import {X,ArrowUpRight} from 'lucide-react';
import {type Look,useStudio} from './Studio';
import {names} from '@/lib/ai/schemas';
import Link from 'next/link';
export function ImproveScoreDrawer({look}:{look:Look}){
  const drawer=useRef<HTMLDialogElement>(null);
  const {update}=useStudio();
  return <><button className="primary w-full my-5" onClick={()=>drawer.current?.showModal()}>How can I improve my score?<ArrowUpRight size={18}/></button>
    <dialog ref={drawer} className="drawer">
      <button className="close" aria-label="Close" onClick={()=>drawer.current?.close()}><X/></button>
      <div className="kicker">Style coach</div><h2>Try these changes</h2>
      {look.result.improveScoreChecklist.map((step,i)=><label className="step" key={i}>
        <input type="checkbox"/><span><small>{names[step.targetCategory]}</small>{step.action}<small>{step.expectedGain}</small></span>
      </label>)}
      <Link className="primary w-full mt-6" href="/compare" onClick={()=>{
        drawer.current?.close();
        update(look);
      }}>Retake / Upload Improved Photo</Link>
    </dialog></>;
}
