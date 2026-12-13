begin;
-- Remove inherited defaults, including TRUNCATE, which bypasses row policies.
revoke all on table public.profiles, public.style_analyses, public.style_comparisons,
  public.wardrobe_items, public.daily_usage from public, anon, authenticated;
grant select on public.profiles to authenticated;
grant select, insert, delete on public.style_analyses, public.style_comparisons,
  public.wardrobe_items to authenticated;

-- Keep the existing permissive owner policies. Additional permissive policies
-- must never widen access to this bucket or these tables.
create policy require_profile_owner on public.profiles as restrictive for all
  using (id=(select auth.uid())) with check (id=(select auth.uid()));
create policy require_analysis_owner on public.style_analyses as restrictive for all
  using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create policy require_comparison_owner on public.style_comparisons as restrictive for all
  using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create policy require_item_owner on public.wardrobe_items as restrictive for all
  using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));

update storage.buckets set public=false, file_size_limit=1400000,
  allowed_mime_types=array['image/jpeg'] where id='looks';
create policy restrict_looks on storage.objects as restrictive for all
  to anon, authenticated
  using (bucket_id <> 'looks' or (storage.foldername(name))[1]=(select auth.uid())::text)
  with check (bucket_id <> 'looks' or (storage.foldername(name))[1]=(select auth.uid())::text);
-- Readiness uses catalog metadata only. No user records leave the database.
create or replace function public.stylecheck_ready() returns boolean
language sql stable security invoker set search_path='' as $$
  select count(*) = 4 and bool_and(relrowsecurity)
    and to_regprocedure('public.save_style_check(uuid,text,integer,jsonb,jsonb,uuid,jsonb)') is not null
    and to_regprocedure('public.take_check(boolean)') is not null
    and to_regprocedure('public.take_guest_check(text,boolean)') is not null
    and not has_table_privilege('anon','public.style_analyses','SELECT')
    and not has_table_privilege('authenticated','public.style_analyses','TRUNCATE')
    and exists (select 1 from pg_catalog.pg_policies where schemaname='public'
      and tablename='style_analyses' and policyname='require_analysis_owner'
      and permissive='RESTRICTIVE')
  from pg_catalog.pg_class
  where relnamespace='public'::regnamespace
    and relname in ('profiles','style_analyses','style_comparisons','wardrobe_items');
$$;
commit;
