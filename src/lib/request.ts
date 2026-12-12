export async function post<T>(url:string,body:unknown):Promise<T>{
  const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=await response.json().catch(()=>null);
  if(!response.ok || !data) throw Error(data?.error || 'Could not finish the check. Try again.');
  return data;
}
