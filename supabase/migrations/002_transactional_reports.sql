begin;
revoke all on public.style_analyses,public.style_comparisons,public.wardrobe_items from anon;
revoke execute on function public.create_style_profile() from public,anon,authenticated;

-- Inserts run under the caller's own RLS policies in one transaction.
create function public.save_style_check(
  analysis_id uuid, occasion_name text, budget int, report jsonb, metrics jsonb,
  prior_id uuid, comparison jsonb
) returns void language plpgsql security invoker set search_path='' as $$
declare
  owner_id uuid := auth.uid();
  previous_score integer;
  current_score integer := (report->>'overallScore')::integer;
begin
  if owner_id is null or (prior_id is null) <> (comparison is null) then
    raise exception 'Invalid report context';
  end if;
  insert into public.style_analyses
    (id,user_id,occasion,budget_inr,privacy_mode,image_path,overall_score,verdict_title,result_json,cv_metrics_json)
  values (analysis_id,owner_id,occasion_name,budget,false,
    owner_id::text||'/'||analysis_id::text||'.jpg',current_score,report->>'verdictTitle',report,metrics);
  if prior_id is not null then
    select overall_score into strict previous_score from public.style_analyses
      where id=prior_id and user_id=owner_id and id<>analysis_id;
    insert into public.style_comparisons
      (user_id,before_analysis_id,after_analysis_id,score_delta,comparison_json)
    values (owner_id,prior_id,analysis_id,current_score-previous_score,comparison);
  end if;
end $$;
revoke all on function public.save_style_check(uuid,text,int,jsonb,jsonb,uuid,jsonb) from public,anon;
grant execute on function public.save_style_check(uuid,text,int,jsonb,jsonb,uuid,jsonb) to authenticated;
commit;
