'use client';
import {useState} from 'react';
import {names} from '@/lib/ai/schemas';
import {type Look,type Comparison,useStudio} from './Studio';
import {Results} from './Results';
function signed(n:number){return (n>0?'+':'')+n;}
export function BeforeAfterComparison({before,notes}:{before:Look;notes:Comparison}){
  const [split,setSplit]=useState(50);
  const {update}=useStudio();
  const after=notes.after;
  return <><div className="spread">
    <div><div className="compare">
      <img src={after.photo.image} alt="After"/>
      <img style={{clipPath:'inset(0 '+(100-split)+'% 0 0)'}} src={before.photo.image} alt="Before"/>
      <div style={{left:split+'%'}}/>
      <input type="range" aria-label="Compare photos" value={split} onChange={e=>setSplit(Number(e.target.value))}/>
    </div><div className="flex justify-between mt-3"><span>Before</span><small>Drag to compare</small><span>After</span></div></div>
    <section>
      <div className="kicker">{after.mock?'Demo comparison':'Style comparison'}</div><h2>Before vs After</h2>
      <h3>{before.result.overallScore} → {after.result.overallScore} <em>({signed(notes.delta)})</em></h3>
      <p>{notes.changes}</p>
      <table><thead><tr><th>Category</th><th>Before</th><th>After</th><th>Change</th></tr></thead>
        <tbody>{notes.categories.map(d=><tr key={d.key}><td>{names[d.key]}</td><td>{d.before}</td><td>{d.after}</td><td>{signed(d.delta)}</td></tr>)}</tbody></table>
      <p><strong>Next adjustment</strong> · {notes.remainingTip}</p>
      <button className="secondary" onClick={()=>update(before)}>Compare another retake</button>
    </section>
  </div><hr/><Results look={after}/></>;
}
