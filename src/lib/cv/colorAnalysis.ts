import type {Point} from './poseDetection';
type RGB=number[];
export function toHex(rgb:RGB) {
  return '#'+rgb.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
}
function light(rgb:RGB) {
  const [r,g,b]=rgb.map(v=>v<=10? v/3294.6 : ((v/255+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
}
export function harmony(colors:RGB[]) {
  const hues=colors.filter(c=>Math.max(...c)-Math.min(...c)>35).map(([r,g,b])=>
    (Math.atan2(Math.sqrt(3)*(g-b),2*r-g-b)*180/Math.PI+360)%360);
  if(hues.length<2) return 'Neutral contrast';
  const distance=Math.max(...hues.flatMap(a=>hues.map(b=>Math.min(Math.abs(a-b),360-Math.abs(a-b)))));
  return distance<28?'Monochrome':distance<85?'Analogous':distance>=150?'Complementary':'Mixed hues';
}

export function clusters(pixels:RGB[]) {
  const sorted=[...pixels].sort((a,b)=>light(a)-light(b));
  let centers=Array.from({length:5},(_,i)=>sorted[Math.floor((i+.5)*sorted.length/5)]);
  let counts:number[]=[];
  for(let round=0;round<10;round++){
    const sums=centers.map(()=>[0,0,0]);
    counts=centers.map(()=>0);
    for(const p of pixels){
      const distances=centers.map(c=>(p[0]-c[0])**2+(p[1]-c[1])**2+(p[2]-c[2])**2);
      const k=distances.indexOf(Math.min(...distances));
      counts[k]++;
      for(let i=0;i<3;i++) sums[k][i]+=p[i];
    }
    centers=centers.map((c,i)=>counts[i]?sums[i].map(v=>v/counts[i]):c);
  }
  return centers.map((c,i)=>({c,count:counts[i]})).sort((a,b)=>b.count-a.count).map(v=>v.c);
}

async function opencv(pixels:RGB[]) {
  const cv=await (await import('@techstark/opencv-js')).default;
  const src=cv.matFromArray(pixels.length,3,cv.CV_32F,pixels.flat());
  const labels=new cv.Mat(), centers=new cv.Mat();
  const criteria=new cv.TermCriteria(cv.TermCriteria_EPS+cv.TermCriteria_MAX_ITER,12,1);
  try {
    cv.kmeans(src,5,labels,criteria,1,cv.KMEANS_PP_CENTERS,centers);
    const counts=[0,0,0,0,0];
    for(const label of labels.data32S) counts[label]++;
    return counts.map((count,i)=>({count,c:Array.from(centers.data32F.slice(i*3,i*3+3)) as number[]}))
      .sort((a,b)=>b.count-a.count).map(v=>v.c);
  } finally {src.delete();labels.delete();centers.delete();}
}

export async function extract(source:HTMLCanvasElement,points:Point[],demo:boolean){
  const canvas=document.createElement('canvas');
  canvas.width=48;canvas.height=64;
  const ctx=canvas.getContext('2d')!;
  const torso=[11,12,23,24].map(i=>points[i]);
  const tracked=torso.every(p=>p?.visibility>.55);
  const x=tracked?torso.reduce((sum,p)=>sum+p.x,0)/4:.5;
  const y=tracked?Math.max(torso[0].y,torso[1].y):.36;
  const w=tracked?Math.max(.06,Math.abs(torso[0].x-torso[1].x)*.83):.32;
  const h=tracked?Math.max(.08,Math.min(.95,torso[2].y+.14)-y):.44;
  ctx.drawImage(source,(x-w/2)*source.width,y*source.height,w*source.width,h*source.height,0,0,48,64);
  const data=ctx.getImageData(0,0,48,64).data;
  const pixels=Array.from({length:data.length/4},(_,i)=>[data[i*4],data[i*4+1],data[i*4+2]]);
  const colors=demo?clusters(pixels):await Promise.race([
    opencv(pixels),new Promise<never>((_,reject)=>setTimeout(reject,4500))
  ]).catch(()=>clusters(pixels));
  const levels=colors.map(light);
  return {palette:colors.map(toHex),harmony:harmony(colors),
    contrast:Math.min(21,Number(((Math.max(...levels)+.05)/(Math.min(...levels)+.05)).toFixed(2)))};
}
