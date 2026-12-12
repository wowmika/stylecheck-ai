export function ScoreRing({score}:{score:number}){
  return <div className="scoreRing" aria-label={'Style score '+score+' out of 100'}>
    <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" fill="none" stroke="currentColor" opacity=".15" strokeWidth="2"/>
    <circle cx="50" cy="50" r="47" fill="none" stroke="#bc9349" strokeWidth="3" pathLength="100" strokeDasharray={score+' 100'} strokeLinecap="round" transform="rotate(-90 50 50)"/></svg>
    <strong>{score}</strong><span>/ 100</span>
  </div>;
}
