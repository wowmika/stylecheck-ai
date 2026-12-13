'use client';
import {Camera,Upload,LoaderCircle} from 'lucide-react';
import {useCallback,useEffect,useRef,useState} from 'react';
import {prepare} from '@/lib/cv/imagePrivacy';
import {landmarks,summarize} from '@/lib/cv/poseDetection';
import {extract} from '@/lib/cv/colorAnalysis';
import {type Shot,useStudio} from './Studio';

export function PhotoInput({onChange,sample=false,locked=false}:{locked?:boolean;onChange:(photo:Shot|null)=>void;sample?:boolean}){
  const {demo}=useStudio();
  const [preview,setPreview]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const task=useRef<AbortController|null>(null);
  const read=useCallback(async (file?:File)=>{
    task.current?.abort();
    const controller=new AbortController();
    task.current=controller;
    let surface:HTMLCanvasElement|undefined;
    setBusy(true);setError('');onChange(null);
    try{
      if(!file){
        const response=await fetch('/editorial.webp',{signal:controller.signal});
        file=new File([await response.blob()],'sample.webp',{type:'image/webp'});
      }
      const {image,canvas}=await prepare(file);
      surface=canvas;
      if(controller.signal.aborted)return;
      setPreview(image);
      const points=demo?[]:await landmarks(canvas,controller.signal);
      if(controller.signal.aborted)return;
      const cv={pose:summarize(points,canvas.width,canvas.height),...await extract(canvas,points,demo)};
      if(!controller.signal.aborted) onChange({image,points,cv});
    }catch(e){if(!controller.signal.aborted){setPreview('');setError((e as Error).message);}}
    finally{
      if(surface) surface.width=surface.height=0;
      if(!controller.signal.aborted)setBusy(false);
    }
  },[demo,onChange]);
  useEffect(()=>{
    let active=true;
    if(sample)queueMicrotask(()=>{if(active)void read();});
    return ()=>{active=false;task.current?.abort();};
  },[sample,read]);
  return <div>
    <div className="drop" onDragOver={e=>e.preventDefault()} onDrop={e=>{
      e.preventDefault();if(!locked && e.dataTransfer.files[0])void read(e.dataTransfer.files[0]);
    }}>
      {preview?<img src={preview} alt="Selected outfit"/>:<><Upload size={32}/><h3>Drop your photo here</h3><small>JPEG, PNG or WebP · up to 15 MB</small></>}
      {busy&&<output className="processing"><LoaderCircle className="animate-spin"/> Reading photo…</output>}
    </div>
    <div className="flex gap-3 flex-wrap mt-3">{['Upload photo','Camera'].map((label,i)=>
      <label key={label} className="secondary picker flex-1">{i?<Camera size={17}/>:<Upload size={17}/>}{label}
        <input type="file" aria-label={label} accept="image/*" capture={i?'environment':undefined} onChange={e=>{
          const file=e.target.files?.[0]; if(file)void read(file);e.target.value='';
        }}/></label>)}</div>
    <small>Camera blocked or unavailable? Use Upload photo instead.</small>
    {error&&<p role="alert">{error}</p>}
  </div>;
}
