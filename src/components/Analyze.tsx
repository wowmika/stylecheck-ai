'use client';
import {useRouter} from 'next/navigation';
import {useState,useRef,useEffect} from 'react';
import {ArrowUpRight,LockKeyhole} from 'lucide-react';
import {occasions,budgets,type Context,analysisResponse} from '@/lib/ai/schemas';
import {useStudio,type Shot,type Look} from './Studio';
import {PhotoInput} from './PhotoInput';
import {post} from '@/lib/request';
import {saveLook} from '@/lib/supabase/save';

export function Analyze({before,sample=false}:{before?:Look; sample?:boolean}){
  const {update,user,demo}=useStudio();
  const [occasion,choose]=useState<Context['occasion']>(before?.occasion??occasions[0]);
  const [budget,setBudget]=useState<Context['budget']>(before?.budget??1000);
  const [privacy,setPrivacy]=useState(true);
  const [photo,setPhoto]=useState<Shot|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const router=useRouter();
  const active=useRef(false);
  useEffect(()=>{
    active.current=true;
    return ()=>{active.current=false;};
  },[]);
  async function run(){
    if(!photo || busy) return;
    setBusy(true);setError('');
    try{
      const reply=await post(
        before?'/api/compare':'/api/analyze',{
          occasion,budget,privacy,photo:{image:photo.image,cv:photo.cv},
          ...(before?{before:{image:before.photo.image,cv:before.photo.cv},original:before.result}:{})
        },analysisResponse);
      if(!active.current)return;
      if(Boolean(before)!==Boolean(reply.comparison)) throw Error("Unexpected comparison response.");
      const look:Look={occasion,budget,privacy,photo,result:reply.result,mock:reply.analysisMode==='mock'};
      if(user && !privacy && !look.mock) {
        try{look.id=await saveLook(user,look,before?.id,reply.comparison);}
        catch{window.alert('Your score is ready. Could not confirm that every part was saved. Check your account before retrying.');}
      }
      if(!active.current)return;
      if(before && reply.comparison){update(before,{...reply.comparison,after:look});router.push('/compare');}
      else{update(look);router.push('/results');}
    } catch(e){setError((e as Error).message);}
    finally{setBusy(false);}
  }
  return <div className="spread">
    <fieldset className="photoField" disabled={busy}><PhotoInput locked={busy} onChange={setPhoto} sample={sample}/></fieldset>
    <div className="settings">
      <div className="kicker">{before?'Second look':'Style check'}</div>
      <h2>{before?'Try the changes':'Set the scene'}</h2>
      {photo&&<small><output>{photo.cv.colourSource} palette · {photo.cv.pose?"MediaPipe pose":demo?"Pose off in demo":"Pose unavailable"}</output></small>}
      {demo&&<p className="notice">Demo · Scores and advice illustrate the sample blazer look. Your colour swatches come from your photo.</p>}
      {before?<p>Keep the same occasion and budget for a fair comparison. {occasion} · ₹{budget}</p>:
      <><fieldset disabled={busy}><legend>What’s the occasion?</legend>
        {occasions.map(o=><button key={o} className="choice" aria-pressed={occasion===o} onClick={()=>choose(o)}>{o}</button>)}</fieldset>
      <fieldset disabled={busy}><legend>Makeover budget</legend>{budgets.map(b=><button key={b} className="choice" aria-pressed={budget===b} onClick={()=>setBudget(b)}>₹{b.toLocaleString('en-IN')}</button>)}</fieldset></>}
      <label className="privacy"><LockKeyhole size={17}/>Privacy Mode (Don&apos;t save my photo)
        <input type="checkbox" role="switch" aria-checked={privacy || !user || demo} checked={privacy || !user || demo} disabled={busy || !!before?.privacy || !user || demo} onChange={e=>setPrivacy(e.target.checked)}/></label>
      <small>{privacy||!user||demo?'No photo saved by StyleCheck.':'Photo and report will be saved to your private account.'} {demo?'The demo sends compressed photos to the app for validation only.':'Compressed images go to the configured AI provider for analysis. Provider retention may apply.'} {before?'Both photos are included.':''}</small>
      <button className="primary w-full mt-5" disabled={!photo||busy} onClick={run}>{busy?'Checking…':before?'Compare looks':'Analyse my look'}<ArrowUpRight size={19}/></button>
      {error&&<p role="alert">{error}</p>}
    </div>
  </div>;
}
