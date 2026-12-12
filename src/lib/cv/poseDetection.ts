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

async function loadDetector(){
  const {FilesetResolver,PoseLandmarker}=await import('@mediapipe/tasks-vision');
  const vision=await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm');
  return PoseLandmarker.createFromOptions(vision,{
    baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'},
    runningMode:'IMAGE',numPoses:1
  });
}
let detector:ReturnType<typeof loadDetector>|undefined;
export async function landmarks(canvas:HTMLCanvasElement):Promise<Point[]>{
  try {
    detector??=loadDetector();
    const model=await detector;
    return model.detect(canvas).landmarks[0]??[];
  } catch {detector=undefined;return [];}
}
