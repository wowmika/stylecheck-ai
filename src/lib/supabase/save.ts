import {client} from './client';
import type {Look,Comparison} from '@/components/Studio';
export async function saveLook(user:string,look:Look,beforeId?:string,notes?:Omit<Comparison,'after'>|null){
  const db=client();
  if(!db || look.privacy || look.mock) return;
  const id=crypto.randomUUID();
  const path=user+'/'+id+'.jpg';
  const file=await (await fetch(look.photo.image)).blob();
  const bucket=db.storage.from('looks');
  const {error}=await bucket.upload(path,file,{contentType:'image/jpeg'});
  if(error) throw error;
  const saved=await db.from('style_analyses').insert({id,user_id:user,occasion:look.occasion,
    budget_inr:look.budget,privacy_mode:false,image_path:path,overall_score:look.result.overallScore,
    verdict_title:look.result.verdictTitle,result_json:look.result,cv_metrics_json:look.photo.cv});
  if(saved.error){await bucket.remove([path]);throw saved.error;}
  if(beforeId && notes){
    const comparison=await db.from('style_comparisons').insert({user_id:user,before_analysis_id:beforeId,
      after_analysis_id:id,score_delta:notes.delta,comparison_json:notes});
    if(comparison.error) throw comparison.error;
  }
  return id;
}
