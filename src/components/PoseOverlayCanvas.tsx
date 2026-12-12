import {useEffect,useRef} from 'react';
import type {Point} from '@/lib/cv/poseDetection';
export function PoseOverlayCanvas({points}:{points:Point[]}){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=ref.current!;
    const ctx=canvas.getContext('2d')!;
    ctx.clearRect(0,0,600,800);
    ctx.lineWidth=4;ctx.strokeStyle='#ffdb92';ctx.fillStyle='white';
    for(const chain of [[15,13,11,12,14,16],[11,23,24,12],[23,25,27],[24,26,28]]){
      chain.forEach((index,i)=>{
        const point=points[index],prev=points[chain[i-1]];
        if(!point || point.visibility<.55)return;
        const x=point.x*600,y=point.y*800;
        if(prev?.visibility>=.55){
          ctx.beginPath();ctx.moveTo(prev.x*600,prev.y*800);ctx.lineTo(x,y);ctx.stroke();
        }
        ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.fill();
      });
    }
  },[points]);
  return <canvas ref={ref} className="absolute inset-0 w-full h-full" width="600" height="800" aria-label="Pose landmarks"/>;
}
