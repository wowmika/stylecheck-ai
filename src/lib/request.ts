import {z} from 'zod';
import {failure} from './ai/schemas';

export async function post<T extends z.ZodType>(url:string,body:unknown,schema:T):Promise<z.infer<T>>{
  const payload=JSON.stringify(body);
  if(new Blob([payload]).size>3800000) throw Error('Please use a smaller photo.');
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),85000);
  let response:Response;
  let data:unknown;
  try{
    response=await fetch(url,{
      method:'POST',headers:{'Content-Type':'application/json'},body:payload,signal:controller.signal
    });
    data=await response.json().catch(()=>null);
  }catch{
    throw Error(controller.signal.aborted?'Check timed out. Please retry.':'Connection lost. Check your network and retry.');
  }finally{clearTimeout(timer);}
  if(!response.ok){
    const problem=failure.safeParse(data);
    throw Error(problem.success?problem.data.error:'Could not finish the check. Try again.');
  }
  const result=schema.safeParse(data);
  if(!result.success) throw Error('The response was incomplete. Please retry.');
  return result.data;
}
