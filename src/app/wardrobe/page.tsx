'use client';
import Link from 'next/link';
import {useState} from 'react';
import {Trash2} from 'lucide-react';
import {useStudio} from '@/components/Studio';
import {occasions,wardrobeResponse} from '@/lib/ai/schemas';
import {post} from '@/lib/request';
export default function Wardrobe(){
  const {items,user,removeItem,demo}=useStudio();
  const [occasion,setOccasion]=useState<string>(occasions[0]);
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  async function suggest(){
    setBusy(true);
    try {
      const res=await post('/api/wardrobe/suggest',{items,occasion},wardrobeResponse);
      setMessage((res.analysisMode==='mock'?'Demo · ':'Live · ')+res.indices.map(i=>items[i].description).join(' + ')+'. '+res.advice);
    } catch(e){setMessage((e as Error).message);}
    finally{setBusy(false);}
  }
  return <main className="narrow"><div className="kicker">{user?'My collection':'This session'}</div><h2>Wardrobe</h2>
    {!items.length?<><p>Save pieces from a style check to plan your next outfit.</p><Link href="/analyze" className="primary">Check my style</Link></>:
      <>{demo&&<p className="notice">Demo · Sample pieces and suggestions</p>}
      {Array.from(new Set(items.map(i=>i.category))).map(category=>
      <section key={category} className="panel"><h3>{category}</h3>
        {items.map((item,i)=>item.category===category&&<div className="piece" key={i}>
          <i style={{background:item.colorHex}}/>{item.color} · {item.description}
          <button aria-label={'Remove '+item.description} onClick={async()=>{
            try{await removeItem(i);setMessage('');}catch(e){setMessage((e as Error).message);}
          }}><Trash2 size={17}/></button></div>)}</section>)}
      <label>Occasion<select value={occasion} onChange={e=>{setOccasion(e.target.value);setMessage('');}}>
        {occasions.map(o=><option key={o}>{o}</option>)}</select></label>
      <button disabled={busy} className="primary" onClick={suggest}>Suggest an Outfit from My Wardrobe</button>
      <p role="status">{message}</p></>}
  </main>;
}
