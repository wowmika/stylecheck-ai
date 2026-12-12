begin;
create type public.plan_tier as enum ('free','premium','pro');
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text, tier public.plan_tier not null default 'free',
  daily_checks_used integer not null default 0, last_check_date date,
  created_at timestamptz not null default now()
);
create table public.style_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  occasion text not null, budget_inr integer not null check (budget_inr in (500,1000,2000)),
  privacy_mode boolean not null default true, image_path text,
  overall_score integer not null check (overall_score between 0 and 100),
  verdict_title text not null, result_json jsonb not null, cv_metrics_json jsonb not null,
  created_at timestamptz not null default now(), unique(user_id,id),
  check (image_path is null or (not privacy_mode and image_path=user_id::text||'/'||id::text||'.jpg'))
);
create table public.style_comparisons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  before_analysis_id uuid not null, after_analysis_id uuid not null,
  score_delta integer not null check(score_delta between -100 and 100),
  comparison_json jsonb not null, created_at timestamptz not null default now(),
  foreign key(user_id,before_analysis_id) references public.style_analyses(user_id,id) on delete cascade,
  foreign key(user_id,after_analysis_id) references public.style_analyses(user_id,id) on delete cascade
);
create table public.wardrobe_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  category text not null, color_hex text not null check(color_hex ~ '^#[0-9a-fA-F]{6}$'),
  color_name text not null, description text not null, source_analysis_id uuid,
  created_at timestamptz not null default now(),
  unique(user_id,category,color_hex,description),
  foreign key(user_id,source_analysis_id) references public.style_analyses(user_id,id) on delete set null (source_analysis_id)
);
create table public.daily_usage (
  token text primary key, used integer not null, day date not null
);
alter table public.profiles enable row level security;
alter table public.style_analyses enable row level security;
alter table public.style_comparisons enable row level security;
alter table public.wardrobe_items enable row level security;
alter table public.daily_usage enable row level security;
revoke all on public.daily_usage,public.profiles from anon,authenticated;
grant select on public.profiles to authenticated;
grant select,insert,delete,update on public.style_analyses,public.style_comparisons,public.wardrobe_items to authenticated;
create policy read_profile on public.profiles for select to authenticated using ((select auth.uid())=id);
create policy own_analyses on public.style_analyses for all to authenticated
  using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy own_comparisons on public.style_comparisons for all to authenticated
  using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy own_items on public.wardrobe_items for all to authenticated
  using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);

create function public.create_style_profile() returns trigger language plpgsql
security definer set search_path='' as $$
begin
  insert into public.profiles(id,email) values(new.id,new.email) on conflict(id) do nothing;
  return new;
end $$;
create trigger style_signup after insert on auth.users for each row execute function public.create_style_profile();
insert into public.profiles(id,email) select id,email from auth.users on conflict do nothing;

create function public.take_guest_check(token text,wardrobe boolean) returns boolean
language plpgsql security definer set search_path='' as $$
declare
  today date := (now() at time zone 'UTC')::date;
  allowed integer := case when wardrobe then 12 else 3 end;
begin
  if token !~ '^[0-9a-f]{64}$' then return false; end if;
  insert into public.daily_usage as d(token,used,day) values ($1,1,today)
    on conflict on constraint daily_usage_pkey do update
    set used=case when d.day=today then d.used+1 else 1 end, day=today
    where d.used<allowed or d.day<>today;
  return found;
end $$;
create function public.take_check(wardrobe boolean) returns boolean
language plpgsql security definer set search_path='' as $$
declare
  today date := (now() at time zone 'UTC')::date;
begin
  if auth.uid() is null then return false; end if;
  if wardrobe then
    return public.take_guest_check(encode(sha256(convert_to(auth.uid()::text,'UTF8')),'hex'),true);
  end if;
  update public.profiles set daily_checks_used=case when last_check_date=today then daily_checks_used+1 else 1 end,
    last_check_date=today where id=auth.uid() and
    (tier<>'free' or last_check_date is distinct from today or daily_checks_used<3);
  return found;
end $$;
revoke execute on function public.take_check(boolean) from public,anon;
grant execute on function public.take_check(boolean) to authenticated;
revoke execute on function public.take_guest_check(text,boolean) from public,anon,authenticated;
grant execute on function public.take_guest_check(text,boolean) to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
  values('looks','looks',false,1400000,array['image/jpeg']) on conflict do nothing;
create policy personal_looks on storage.objects for all to authenticated
  using (bucket_id='looks' and (storage.foldername(name))[1]=(select auth.uid())::text)
  with check (bucket_id='looks' and (storage.foldername(name))[1]=(select auth.uid())::text);
commit;
