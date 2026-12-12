import Link from 'next/link';
import {ArrowUpRight,ArrowRight,LockKeyhole,Sparkle} from 'lucide-react';
import {ScoreRing} from '@/components/ScoreRing';

export default function Home(){
  return <main className="hero">
    <section className="lead">
      <div className="kicker"><Sparkle size={16} fill="currentColor"/> Personal style studio</div>
      <h1>Your look,<br/><em>decoded.</em></h1>
      <p>Get a style score, discover what works and try small changes to your outfit, pose and lighting.</p>
      <div className="heroActions">
        <Link className="primary" href="/analyze">Check my style <ArrowUpRight size={20}/></Link>
        <Link className="link" href="/analyze?sample=1">Try a sample <ArrowRight size={17}/></Link>
      </div>
      <small className="flex items-center gap-2"><LockKeyhole size={14}/> Private by default. You choose what to save.</small>
    </section>
    <figure className="cover">
      <img src="/editorial.webp" alt="Camel blazer layered over a black knit with ivory trousers and a gold belt buckle" fetchPriority="high"/>
      <figcaption className="sample"><ScoreRing score={86}/><div>
        <span className="kicker">Sample score</span><h3>Tailored ease</h3>
        <div className="flex gap-1.5">{['#191817','#88644c','#b59b7a','#dfc29d','#f4e7d4'].map(color=><i key={color} style={{background:color}}/>)}</div>
      </div></figcaption>
    </figure>
  </main>;
}
