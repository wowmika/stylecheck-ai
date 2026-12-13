import {client} from './client';
import type {Look,Comparison} from '@/components/Studio';
export async function saveLook(user:string,look:Look,beforeId?:string,notes?:Omit<Comparison,'after'>|null){
  if(look.privacy!==false || look.mock!==false) return;
  const db=client();
  if(!db) throw Error('Storage unavailable');
  const id=crypto.randomUUID();
  const path=user+'/'+id+'.jpg';
  const file=await (await fetch(look.photo.image)).blob();
  const bucket=db.storage.from('looks');
  const {error}=await bucket.upload(path,file,{contentType:'image/jpeg'});
  if(error) throw error;
  const {error:saveError}=await db.rpc('save_style_check',{
    analysis_id:id,occasion_name:look.occasion,budget:look.budget,
    report:look.result,metrics:look.photo.cv,prior_id:beforeId??null,
    comparison:beforeId?notes??null:null
  });
  if(saveError){
    // A lost reply may follow a successful commit. Check before removing a photo.
    const existing=await db.from('style_analyses').select('id').eq('id',id).maybeSingle();
    if(existing.data) return id;
    if(!existing.error) await bucket.remove([path]);
    throw saveError;
  }
  return id;
}
