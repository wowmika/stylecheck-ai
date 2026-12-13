import type { Metrics } from '../ai/schemas';
export type Point = {x:number;y:number;z:number;visibility:number};
export function summarize(points:Point[],width:number,height:number):Metrics['pose'] {
  const visible=(...ids:number[])=>ids.every(i=>points[i]?.visibility>.55);
  if(!visible(11,12)) return null;
  function slope(i:number,j:number) {
    const a=points[i],b=points[j];
    return Math.round(Math.atan2(Math.abs(a.y-b.y)*height,Math.abs(a.x-b.x)*width)*180/Math.PI);
  }
  const tilt=slope(11,12);
  let torsoLeanDeg=null;
  if(visible(23,24)){
    const dx=(points[11].x+points[12].x-points[23].x-points[24].x)*width;
    const dy=(points[11].y+points[12].y-points[23].y-points[24].y)*height;
    torsoLeanDeg=Math.round(Math.atan2(Math.abs(dx),Math.abs(dy))*180/Math.PI);
  }
  return {
    shoulderAlignmentDeg:tilt,torsoLeanDeg,
    postureScoreHint:Math.max(0,100-tilt*2-(torsoLeanDeg??0)),
    bodyAngle:Math.abs(points[11].z-points[12].z)>.12?'angled':'front-facing',
    headTiltDeg:visible(7,8)?slope(7,8):null,
    stance:visible(27,28)?(Math.abs(points[27].x-points[28].x)>.15?'open':'narrow'):'out of frame'
  };
}


const modelUrl='https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

export async function landmarks(canvas:HTMLCanvasElement,signal:AbortSignal):Promise<Point[]>{
  const job=new AbortController();
  let finish:()=>void;
  const cancelled=new Promise<[]>(resolve=>{finish=()=>{job.abort();resolve([]);};});
  const stop=()=>finish();
  if(signal.aborted)return [];
  signal.addEventListener('abort',stop,{once:true});
  const timer=setTimeout(stop,6500);
  async function detect(){
    const {FilesetResolver,PoseLandmarker}=await import('@mediapipe/tasks-vision');
    if(job.signal.aborted)return [];
    const vision=await FilesetResolver.forVisionTasks('/pose-wasm');
    const response=await fetch(modelUrl,{signal:job.signal,mode:'cors',credentials:'omit'});
    if(!response.ok)return [];
    const modelAssetBuffer=new Uint8Array(await response.arrayBuffer());
    if(job.signal.aborted)return [];
    const model=await PoseLandmarker.createFromOptions(vision,{
      baseOptions:{modelAssetBuffer,delegate:'CPU'},runningMode:'IMAGE',numPoses:1
    });
    try{return job.signal.aborted?[]:model.detect(canvas).landmarks[0]??[];}
    finally{model.close();}
  }
  try{return await Promise.race([detect(),cancelled]);}
  catch{return [];}
  finally{clearTimeout(timer);signal.removeEventListener('abort',stop);}
}
