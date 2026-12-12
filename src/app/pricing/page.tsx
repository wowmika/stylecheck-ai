'use client';
import {useRef,useState} from 'react';
import Link from 'next/link';
export default function Plans(){
  const [plan,select]=useState('');
  const ref=useRef<HTMLDialogElement>(null);
  return <main><div className="kicker">Membership</div><h2>Choose your plan</h2>
    <p>Paid plans are previews. No payment or subscription is created.</p>
    <section className="grid gap-5 md:grid-cols-3 mt-8">
      {[['Free','0','3 checks per day. Each comparison uses one check.'],
        ['Premium','149','Planned unlimited style checks and extended wardrobe history.'],
        ['Professional','499','Planned Premium features, client collections and exportable reports.']].map(([name,cost,copy])=>
      <article key={name} className="panel flex flex-col"><h3>{name}</h3><h2>₹{cost}<small> / month</small></h2><p className="grow">{copy}</p>
        {name==='Free'?<Link className="secondary" href="/analyze">Start free</Link>:
          <button className="primary" onClick={()=>{select(name);ref.current?.showModal();}}>Preview upgrade</button>}</article>)}
    </section>
    <dialog ref={ref}><h3>{plan} preview</h3><p>This is a simulation. Your free plan stays active.</p>
      <button className="primary" onClick={()=>ref.current?.close()}>Done</button></dialog></main>;
}
