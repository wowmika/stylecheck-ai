import {z} from 'zod';
import {failure} from './ai/schemas';

export async function post<T extends z.ZodType>(url:string,body:unknown,schema:T):Promise<z.infer<T>>{
  const response=await fetch(url,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  });
  const data=await response.json().catch(()=>null);
  if(!response.ok){
    const problem=failure.safeParse(data);
    throw Error(problem.success?problem.data.error:'Could not finish the check. Try again.');
  }
  const result=schema.safeParse(data);
  if(!result.success) throw Error('The response was incomplete. Please retry.');
  return result.data;
}
