-- Readiness uses catalog metadata only. No user records leave the database.
create function public.stylecheck_ready() returns boolean
language sql stable security invoker set search_path='' as $$
  select count(*) = 4 and bool_and(relrowsecurity)
    and to_regprocedure('public.save_style_check(uuid,text,integer,jsonb,jsonb,uuid,jsonb)') is not null
    and to_regprocedure('public.take_check(boolean)') is not null
    and to_regprocedure('public.take_guest_check(text,boolean)') is not null
  from pg_catalog.pg_class
  where relnamespace='public'::regnamespace
    and relname in ('profiles','style_analyses','style_comparisons','wardrobe_items');
$$;
revoke all on function public.stylecheck_ready() from public;
grant execute on function public.stylecheck_ready() to anon,authenticated;
