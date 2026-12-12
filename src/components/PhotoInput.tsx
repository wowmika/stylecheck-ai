'use client';
import {Camera,Upload,LoaderCircle} from 'lucide-react';
import {useCallback,useEffect,useRef,useState} from 'react';
import {prepare} from '@/lib/cv/imagePrivacy';
import {landmarks,summarize} from '@/lib/cv/poseDetection';
import {extract} from '@/lib/cv/colorAnalysis';
import {type Shot,useStudio} from './Studio';

export function PhotoInput({onChange,sample=false}:{onChange:(photo:Shot|null)=>void;sample?:boolean}){
  const {demo}=useStudio();
  const [preview,setPreview]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const sequence=useRef(0);
  const read=useCallback(async (file?:File)=>{
    const id=++sequence.current;
    setBusy(true);setError('');onChange(null);
    try{
      if(!file){
        const response=await fetch('/editorial.webp');
        file=new File([await response.blob()],'sample.webp',{type:'image/webp'});
      }
      const {image,canvas}=await prepare(file);
      if(id!==sequence.current)return;
      setPreview(image);
      const points=demo?[]:await Promise.race([landmarks(canvas),
        new Promise<[]>((resolve)=>setTimeout(()=>resolve([]),6500))]);
      const cv={pose:summarize(points,canvas.width,canvas.height),...await extract(canvas,points,demo)};
      if(id===sequence.current) onChange({image,points,cv});
    }catch(e){if(id===sequence.current){setPreview('');setError((e as Error).message);}}
    finally{if(id===sequence.current)setBusy(false);}
  },[demo,onChange]);
  useEffect(()=>{if(sample)void Promise.resolve().then(()=>read());},[sample,read]);
  return <div>
    <div className="drop" onDragOver={e=>e.preventDefault()} onDrop={e=>{
      e.preventDefault();if(e.dataTransfer.files[0])void read(e.dataTransfer.files[0]);
    }}>
      {preview?<img src={preview} alt="Selected outfit"/>:<><Upload size={32}/><h3>Drop your photo here</h3><small>JPEG, PNG or WebP · up to 15 MB</small></>}
      {busy&&<span role="status" className="processing"><LoaderCircle className="animate-spin"/> Reading photo…</span>}
    </div>
    <div className="flex gap-3 flex-wrap mt-3">{['Upload photo','Camera'].map((label,i)=>
      <label key={label} className="secondary picker flex-1">{i?<Camera size={17}/>:<Upload size={17}/>}{label}
        <input type="file" aria-label={label} accept="image/*" capture={i?'environment':undefined} onChange={e=>{
          const file=e.target.files?.[0]; if(file)void read(file);e.target.value='';
        }}/></label>)}</div>
    {error&&<p role="alert">{error}</p>}
  </div>;
}
