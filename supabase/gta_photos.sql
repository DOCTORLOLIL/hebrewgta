-- GTA עברית: צילומי גולשים (פרויקט TOOLS)
create table public.gta_photos(
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  page text not null check (page in ('weapons','safes','secrets','packages')),
  card text not null check (length(card) between 1 and 120),
  path text not null unique check (path ~ '^p/[0-9a-f-]{36}\.jpg$'),
  name text check (length(name) <= 40),
  status text not null default 'pending' check (status in ('pending','approved','rejected'))
);
alter table public.gta_photos enable row level security;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('gta-photos','gta-photos',true,3145728,array['image/jpeg']);
create policy "gta photos anon upload" on storage.objects for insert to anon, authenticated
with check (bucket_id='gta-photos' and name ~ '^p/[0-9a-f-]{36}\.jpg$');

CREATE OR REPLACE FUNCTION public.gta_photo_set(pass text, p_id bigint, p_status text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare st int := staff_check(pass);
begin
  if st <> 200 then perform set_config('response.status', st::text, true); return st; end if;
  if p_status not in ('approved','rejected','pending') then return 400; end if;
  update gta_photos set status=p_status where id=p_id;
  return 200;
end $function$
;

CREATE OR REPLACE FUNCTION public.gta_photo_submit(p_page text, p_card text, p_path text, p_name text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare h json; ip text;
begin
  perform pg_advisory_xact_lock(hashtext('gta_photo_submit'));
  h := nullif(current_setting('request.headers', true), '')::json;
  ip := md5(coalesce(h->>'cf-connecting-ip', h->>'x-forwarded-for', '?'));
  delete from public.abuse_log where at < now() - interval '2 days';
  if (select count(*) from public.abuse_log where kind='gta' and key=ip and at > now()-interval '1 hour') >= 6
     or (select count(*) from public.abuse_log where kind='gta' and at > now()-interval '1 hour') >= 60 then
    return 429;
  end if;
  if not exists (select 1 from storage.objects where bucket_id='gta-photos' and name=p_path) then return 400; end if;
  insert into public.gta_photos(page,card,path,name) values (p_page, left(p_card,120), p_path, nullif(left(trim(coalesce(p_name,'')),40),''));
  insert into public.abuse_log(kind,key) values ('gta', ip);
  return 200;
end $function$
;

CREATE OR REPLACE FUNCTION public.gta_photos_admin(pass text)
 RETURNS TABLE(id bigint, created_at timestamp with time zone, page text, card text, path text, name text, status text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare st int := staff_check(pass);
begin
  if st <> 200 then perform set_config('response.status', st::text, true); return; end if;
  return query select g.id,g.created_at,g.page,g.card,g.path,g.name,g.status from gta_photos g
    where g.status<>'rejected' order by (g.status='pending') desc, g.created_at desc limit 300;
end $function$
;

CREATE OR REPLACE FUNCTION public.gta_photos_approved(p_page text)
 RETURNS TABLE(card text, path text, name text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select card, path, name from gta_photos where status='approved' and page=p_page order by created_at;
$function$
;
