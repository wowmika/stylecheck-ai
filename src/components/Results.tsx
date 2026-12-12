'use client';
import {useState} from 'react';
import {motion} from 'motion/react';
import Link from 'next/link';
import {names,weights,type Result} from '@/lib/ai/schemas';
import {useStudio,type Look} from './Studio';
import {ImproveScoreDrawer} from './ImproveScoreDrawer';
import {PoseOverlayCanvas} from './PoseOverlayCanvas';
import {ScoreRing} from './ScoreRing';

function CategoryBreakdown({result}:{result:Result}){
  return <section className="panel"><h3>Why this score?</h3>
    {result.categories.map((item,i)=><details key={item.key}>
      <summary>{names[item.key]} <b>{item.score}</b>
        <span className="track"><motion.div initial={{width:0}} animate={{width:item.score+'%'}}
          transition={{delay:i*.06,duration:.55}} style={{width:item.score+'%'}}/></span>
      </summary>
      <small>{weights[item.key]}% of the overall score</small><p>{item.reasoning}</p><p><strong>Try this</strong> · {item.quickFix}</p>
    </details>)}
  </section>;
}
function BudgetMakeoverCard({result:r}:{result:Result}){
  return <><h3>Within ₹{r.budgetMakeover.budgetInr.toLocaleString('en-IN')}</h3>
    {r.budgetMakeover.suggestions.map((item,i)=><p key={i}><strong>{item.item} · ₹{item.estimatedCostInr}</strong><br/>{item.impact}</p>)}
    <small>Estimated prices in INR.</small></>;
}
function ColorPaletteStrip({look}:{look:Look}){
  return <div className="palette">{look.photo.cv.palette.map((color,i)=>
    <div key={i}><div style={{background:color}}/>{color}</div>)}</div>;
}
function Insights({look}:{look:Look}){
  const [tab,select]=useState(0);
  const r=look.result;
  const {poseCoaching:p,instagramReadiness:ig,colourHarmony:c,occasionFit:o}=r;
  return <section className="panel"><div className="tabs">{['Coach','Pose & photo','Colour & occasion','Budget'].map((v,i)=>
    <button key={v} aria-pressed={tab===i} onClick={()=>select(i)}>{v}</button>)}</div>
    {tab===0&&<><h3>Three things to try</h3><ol>{r.topThreeImprovements.map((line,i)=><li key={i}>{line}</li>)}</ol></>}
    {tab===1&&<><h3>Pose coaching</h3><p>{p.currentIssue} {p.suggestedAdjustment}</p><p>{p.cameraAngleTip}</p>
      <h3>Instagram readiness · {ig.score}</h3><p>{ig.framingTip} {ig.lightingTip} {ig.cropSuggestion}</p></>}
    {tab===2&&<><h3>{c.harmonyType}</h3><p>{c.verdict} {c.swapSuggestion}</p>
      <small>Estimated palette contrast · {look.photo.cv.contrast}:1</small>
      <h3>{o.occasion} · {o.suitabilityScore}</h3><p>{o.verdict}</p></>}
    {tab===3&&<BudgetMakeoverCard result={r}/>}
  </section>;
}

export function Results({look}:{look:Look}){
  const {saveItems,update}=useStudio();
  const [overlay,setOverlay]=useState(false);
  const [swatches,setSwatches]=useState(true);
  const [notice,setNotice]=useState('');
  const r=look.result;
  return <div className="spread">
    <aside>
      <div className="look"><img src={look.photo.image} alt="Outfit under review"/>
        {overlay&&<PoseOverlayCanvas points={look.photo.points}/>}</div>
      <div className="flex gap-3 flex-wrap mt-4">
        <button className="choice" aria-pressed={swatches} onClick={()=>setSwatches(!swatches)}>Colour swatches</button>
        {look.photo.cv.pose&&<button className="choice" aria-pressed={overlay} onClick={()=>setOverlay(!overlay)}>Pose overlay</button>}
      </div>
      {swatches&&<ColorPaletteStrip look={look}/>}
      <small>{look.photo.cv.pose?'Estimated from pose landmarks.':'Pose unavailable. Palette estimated from the centre of the photo.'}</small>
      {!!r.detectedWardrobeItems.length&&<button className="secondary mt-5 w-full" onClick={async()=>{
        try{await saveItems(r.detectedWardrobeItems);setNotice('Saved to wardrobe.');}
        catch(e){setNotice((e as Error).message);}
      }}>Save items to Wardrobe</button>}
      <p role="status">{notice}</p>
    </aside>
    <div>
      <div className="kicker">{look.mock?"Mock analysis":"Live analysis"} · {look.photo.cv.colourSource} palette</div>
      {look.mock&&<p className="notice">Demo · Sample scores and wardrobe items. Only the palette is measured from your image.</p>}
      <div className="scoreHead"><ScoreRing score={r.overallScore}/><div>
        <div className="kicker">Overall style score</div><h2>{r.verdictTitle}</h2></div></div>
      <p>{r.editorialSummary}</p>
      <ImproveScoreDrawer look={look}/>
      <CategoryBreakdown result={r}/><Insights look={look}/>
      <Link href="/analyze" className="link" onClick={()=>update(null)}>Start a new check</Link>
    </div></div>;
}
export function Empty(){
  return <section className="narrow"><h2>Start with a photo</h2><p>Your session photos clear on reload.</p>
    <Link href="/analyze" className="primary">Check my style</Link></section>;
}
