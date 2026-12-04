-- Official WorkSays is a platform entity, never a worker or an auth identity.
begin;
create table private.content_staff(user_id uuid primary key references auth.users on delete cascade, role text not null check(role in ('editor','publisher','administrator')));
create function private.content_role() returns text language sql stable security definer set search_path='' as $$ select case when private.is_admin() then 'administrator' else (select role from private.content_staff where user_id=auth.uid()) end $$;
revoke all on function private.content_role() from public;
grant execute on function private.content_role() to authenticated;
create function public.content_role() returns text language sql stable security definer set search_path='' as $$ select private.content_role() $$;
revoke all on function public.content_role() from public; grant execute on function public.content_role() to authenticated;

create table public.official_pages(
 username text primary key check(username='worksays'), display_name text not null default 'WorkSays',
 tagline text not null default 'Let Your Work Speak.', category text not null default 'Professional Networking and Community',
 location text not null default 'India — Global', about text not null check(length(about)<=3000)
);
insert into public.official_pages(username,about) values('worksays','WorkSays is a professional networking platform built for people whose skills speak louder than their qualifications.

Our mission is to give every skilled worker a professional identity, recognition and access to better opportunities.

Discover talented professionals, showcase your work, connect with employers, learn new skills and find your next opportunity.

No matter what you do, your work deserves recognition.

WorkSays — Let Your Work Speak.');
alter table public.profiles add column username text unique check(username ~ '^[a-z0-9_]{3,30}$' and username<>'worksays');
grant update(username) on public.profiles to authenticated;

create table public.official_posts(
 id uuid primary key default gen_random_uuid(), kind text not null default 'text' check(kind in ('text','images','video','poll','article','newsletter','announcement','challenge','job','banner','story','skill','before_after','education')),
 title text not null default '' check(length(title)<=180), body text not null default '' check(length(body)<=30000),
 language text not null default 'en' check(language ~ '^[a-z]{2,3}(-[A-Za-z]{2,4})?$'),
 translations jsonb not null default '{}' check(jsonb_typeof(translations)='object' and octet_length(translations::text)<=120000),
 tags text[] not null default '{}', skills text[] not null default '{}', mentions uuid[] not null default '{}', city text not null default '' check(length(city)<=80),
 state text not null default 'draft' check(state in ('draft','scheduled','published','archived','deleted')),
 publish_at timestamptz, published_at timestamptz, pinned boolean not null default false, featured boolean not null default false,
 public_access boolean not null default true, cta text not null default 'worker' check(cta in ('none','worker','employer','customer')),
 link_url text not null default '' check(link_url='' or link_url ~ '^https://[^[:space:]]+$'),
 campaign text not null default '' check(length(campaign)<=80),
 poll_options text[] not null default '{}', poll_ends_at timestamptz,
 created_by uuid references public.profiles, updated_by uuid references public.profiles,
 revision integer not null default 1, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(cardinality(tags)<=20 and cardinality(skills)<=20 and cardinality(mentions)<=20),
 check(cardinality(poll_options)<=8), check(state<>'scheduled' or publish_at is not null)
);
create index official_posts_state_date on public.official_posts(state,publish_at,published_at desc);
create function private.official_visible(pid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.official_posts where id=pid and state='published' and (public_access or auth.uid() is not null))
$$;
revoke all on function private.official_visible(uuid) from public;
grant usage on schema private to anon;
grant execute on function private.official_visible(uuid) to anon,authenticated;

create table public.official_media(
 id uuid primary key default gen_random_uuid(), post_id uuid references public.official_posts on delete set null,
 path text not null unique, name text not null check(length(name)<=180), mime text not null check(mime in ('image/jpeg','image/png','image/webp','video/mp4','video/webm','text/vtt')),
 bytes bigint not null check(bytes between 1 and 52428800), alt text not null default '' check(length(alt)<=400),
 language text not null default 'en', purpose text not null default 'attachment' check(purpose in ('attachment','thumbnail','subtitles')),
 position integer not null default 0, created_by uuid default auth.uid() references public.profiles, created_at timestamptz not null default now()
);
create table public.official_follows(user_id uuid primary key references public.profiles on delete cascade, muted boolean not null default false, newsletter boolean not null default false, created_at timestamptz not null default now());
create table public.official_engagements(post_id uuid not null references public.official_posts on delete cascade,user_id uuid not null references public.profiles on delete cascade,kind text not null check(kind in ('like','save','repost')),created_at timestamptz not null default now(),primary key(post_id,user_id,kind));
create table public.official_comments(id uuid primary key default gen_random_uuid(),post_id uuid not null references public.official_posts on delete cascade,user_id uuid not null references public.profiles on delete cascade,display_name text not null default '',body text not null check(length(trim(body)) between 1 and 2000),hidden boolean not null default false,created_at timestamptz not null default now());
create table public.official_votes(post_id uuid not null references public.official_posts on delete cascade,user_id uuid not null references public.profiles on delete cascade,choice integer not null,created_at timestamptz not null default now(),primary key(post_id,user_id));
create table public.official_reports(id uuid primary key default gen_random_uuid(),post_id uuid not null references public.official_posts,comment_id uuid references public.official_comments,user_id uuid not null references public.profiles,reason text not null check(length(trim(reason)) between 10 and 2000),status text not null default 'open' check(status in ('open','reviewed','dismissed')),created_at timestamptz not null default now());
create table public.official_messages(id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles,body text not null check(length(trim(body)) between 1 and 5000),from_staff boolean not null default false,actor_id uuid default auth.uid() references public.profiles,created_at timestamptz not null default now());
create table private.content_audit(id bigint generated always as identity primary key,actor_id uuid,action text not null,record_id text not null,old_value jsonb,new_value jsonb,created_at timestamptz not null default now());
create table private.content_events(id bigint generated always as identity primary key,post_id uuid references public.official_posts on delete cascade,session_id uuid not null,kind text not null check(kind in ('impression','profile_visit','video_view','watch','share','link','join')),seconds integer not null default 0,language text not null default 'en',created_at timestamptz not null default now());
create index content_events_lookup on private.content_events(session_id,post_id,kind,created_at);
create table private.content_registrations(user_id uuid primary key references public.profiles on delete cascade,post_id uuid not null references public.official_posts,campaign text not null default '',created_at timestamptz not null default now());

create function private.content_audit() returns trigger language plpgsql security definer set search_path='' as $$ begin
 insert into private.content_audit(actor_id,action,record_id,old_value,new_value) values(auth.uid(),tg_table_name||':'||tg_op,coalesce(to_jsonb(new)->>'id',to_jsonb(new)->>'user_id',to_jsonb(old)->>'id',to_jsonb(old)->>'user_id','worksays'),case when tg_op<>'INSERT' then to_jsonb(old) end,case when tg_op<>'DELETE' then to_jsonb(new) end);
 return coalesce(new,old); end $$;
revoke all on function private.content_audit() from public;
create trigger official_post_audit after insert or update or delete on public.official_posts for each row execute function private.content_audit();
create trigger official_comment_audit after update or delete on public.official_comments for each row execute function private.content_audit();
create trigger official_staff_audit after insert or update or delete on private.content_staff for each row execute function private.content_audit();
create trigger official_page_audit after update on public.official_pages for each row execute function private.content_audit();

create function private.guard_official_post() returns trigger language plpgsql security definer set search_path='' as $$
 declare r text:=private.content_role(); item record;
 begin
 -- Database-owner cron has no JWT. API requests must have a staff role.
 if auth.uid() is not null then
  if r is null then raise exception 'Content staff permission required'; end if;
  if r='editor' and (new.state<>'draft' or new.pinned or new.featured or (tg_op='UPDATE' and old.state<>'draft')) then raise exception 'Publisher permission required'; end if;
 end if;
 if tg_op='INSERT' then new.created_by:=auth.uid(); new.created_at:=now(); new.revision:=1;
 else
  if new.revision<>old.revision then raise exception 'This post changed. Reload before saving.'; end if;
  new.created_by:=old.created_by; new.created_at:=old.created_at; new.revision:=old.revision+1;
  if old.kind='poll' and exists(select 1 from public.official_votes where post_id=old.id) and new.poll_options<>old.poll_options then raise exception 'Poll options cannot change after voting'; end if;
 end if;
 new.updated_by:=auth.uid();new.updated_at:=now();
 if new.state in ('scheduled','published') then
  if length(trim(new.body))=0 and length(trim(new.title))=0 then raise exception 'Add a title or caption'; end if;
  if new.kind='poll' and (cardinality(new.poll_options)<2 or new.poll_ends_at is null or new.poll_ends_at<=coalesce(new.publish_at,now())) then raise exception 'Poll needs 2–8 options and a future closing time'; end if;
  if new.kind in ('images','video','before_after','banner') and not exists(select 1 from public.official_media where post_id=new.id and purpose='attachment') then raise exception 'Upload media before publishing'; end if;
 end if;
 for item in select * from jsonb_each(new.translations) loop
  if item.key !~ '^[a-z]{2,3}(-[A-Za-z]{2,4})?$' or jsonb_typeof(item.value)<>'object' or coalesce(length(item.value->>'body'),0)>30000 or coalesce(length(item.value->>'title'),0)>180 then raise exception 'Invalid translation'; end if;
 end loop;
 if new.state='published' then new.published_at:=coalesce(case when tg_op='UPDATE' then old.published_at end,now());
 else new.published_at:=case when tg_op='UPDATE' then old.published_at end; end if;
 return new; end $$;
revoke all on function private.guard_official_post() from public;
create trigger guard_official_post before insert or update on public.official_posts for each row execute function private.guard_official_post();

create function private.guard_official_media() returns trigger language plpgsql security definer set search_path='' as $$ begin
 if tg_op='UPDATE' then
  if private.content_role()='editor' and old.post_id is not null and exists(select 1 from public.official_posts where id=old.post_id and state<>'draft') then raise exception 'Publisher permission required for published media';end if;
  if (new.path,new.mime,new.bytes,new.created_by,new.created_at) is distinct from (old.path,old.mime,old.bytes,old.created_by,old.created_at) then raise exception 'Media files are immutable. Upload a new file.';end if;
 else
  new.created_by:=auth.uid();new.created_at:=now();
  if not exists(select 1 from storage.objects where bucket_id='worksays-official' and name=new.path) then raise exception 'Upload the file before attaching it';end if;
 end if;
 if (new.purpose='thumbnail' and new.mime not like 'image/%') or (new.purpose='subtitles' and new.mime<>'text/vtt') or (new.mime='text/vtt' and new.purpose<>'subtitles') then raise exception 'Media format does not match its purpose';end if;
 return new;end $$;
revoke all on function private.guard_official_media() from public;
create trigger official_media_guard before insert or update on public.official_media for each row execute function private.guard_official_media();

create function private.guard_official_activity() returns trigger language plpgsql security definer set search_path='' as $$
 declare count_recent integer; me uuid:=auth.uid(); options integer; ends timestamptz;
 begin
 if tg_op='INSERT' then
  new.created_at:=now();
  perform pg_advisory_xact_lock(hashtextextended(me::text||tg_table_name,0));
  execute format('select count(*) from public.%I where user_id=$1 and created_at>now()-interval ''1 minute''',tg_table_name) into count_recent using me;
  if count_recent>=20 then raise exception 'Too many requests. Please wait a minute.'; end if;
 end if;
 if tg_table_name='official_comments' then
  if tg_op='INSERT' then new.hidden:=false; select display_name into new.display_name from public.profiles where id=me; end if;
 elsif tg_table_name='official_votes' then
  select cardinality(poll_options),poll_ends_at into options,ends from public.official_posts where id=new.post_id and kind='poll' and state='published';
  if options is null or ends<=now() or new.choice<0 or new.choice>=options then raise exception 'This poll is closed or option is invalid';end if;
 elsif tg_table_name='official_messages' then new.actor_id:=me;
 end if;return new;end $$;
revoke all on function private.guard_official_activity() from public;
create trigger official_comment_guard before insert on public.official_comments for each row execute function private.guard_official_activity();
create trigger official_vote_guard before insert or update on public.official_votes for each row execute function private.guard_official_activity();
create trigger official_message_guard before insert on public.official_messages for each row execute function private.guard_official_activity();
create trigger official_report_guard before insert on public.official_reports for each row execute function private.guard_official_activity();
create trigger official_engagement_guard before insert on public.official_engagements for each row execute function private.guard_official_activity();

do $$ declare t text; begin foreach t in array array['official_pages','official_posts','official_media','official_follows','official_engagements','official_comments','official_votes','official_reports','official_messages'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 end loop; end $$;
grant select on public.official_pages,public.official_posts,public.official_media,public.official_comments to anon;
grant insert,update on public.official_posts,public.official_media to authenticated;
grant update(display_name,tagline,category,location,about) on public.official_pages to authenticated;
grant insert,delete on public.official_follows,public.official_engagements,public.official_comments to authenticated;
grant update(muted,newsletter) on public.official_follows to authenticated;
grant update(hidden) on public.official_comments to authenticated;
grant insert on public.official_votes,public.official_reports,public.official_messages to authenticated;
grant update(choice) on public.official_votes to authenticated;
grant update(status) on public.official_reports to authenticated;
create policy official_page_read on public.official_pages for select to anon,authenticated using(true);
create policy official_page_edit on public.official_pages for update to authenticated using(private.content_role()='administrator') with check(private.content_role()='administrator');
create policy official_posts_public on public.official_posts for select to anon using(state='published' and public_access);
create policy official_posts_members on public.official_posts for select to authenticated using(state='published' or private.content_role() is not null);
create policy official_posts_add on public.official_posts for insert to authenticated with check(private.content_role() is not null);
create policy official_posts_edit on public.official_posts for update to authenticated using(private.content_role() in ('publisher','administrator') or (private.content_role()='editor' and state='draft')) with check(private.content_role() is not null);
create policy official_media_public on public.official_media for select to anon,authenticated using(private.official_visible(post_id));
create policy official_media_staff on public.official_media for all to authenticated using(private.content_role() is not null) with check(private.content_role() is not null and (post_id is null or exists(select 1 from public.official_posts where id=post_id and (state='draft' or private.content_role() in ('publisher','administrator')))));
create policy official_follow_own on public.official_follows for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy official_engagement_own on public.official_engagements for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid() and private.official_visible(post_id));
create policy official_comments_read on public.official_comments for select to anon,authenticated using(not hidden and private.official_visible(post_id));
create policy official_comments_staff on public.official_comments for select to authenticated using(private.content_role() is not null);
create policy official_comments_add on public.official_comments for insert to authenticated with check(user_id=auth.uid() and private.official_visible(post_id));
create policy official_comments_delete on public.official_comments for delete to authenticated using(user_id=auth.uid());
create policy official_comments_moderate on public.official_comments for update to authenticated using(private.content_role() in ('publisher','administrator')) with check(private.content_role() in ('publisher','administrator'));
create policy official_votes_own on public.official_votes for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid() and private.official_visible(post_id));
create policy official_reports_read on public.official_reports for select to authenticated using(user_id=auth.uid() or private.content_role() in ('publisher','administrator'));
create policy official_reports_add on public.official_reports for insert to authenticated with check(user_id=auth.uid() and status='open' and private.official_visible(post_id) and (comment_id is null or exists(select 1 from public.official_comments where id=comment_id and post_id=official_reports.post_id)));
create policy official_reports_review on public.official_reports for update to authenticated using(private.content_role() in ('publisher','administrator')) with check(private.content_role() in ('publisher','administrator'));
create policy official_messages_read on public.official_messages for select to authenticated using(user_id=auth.uid() or private.content_role() is not null);
create policy official_messages_send on public.official_messages for insert to authenticated with check((user_id=auth.uid() and not from_staff) or (from_staff and private.content_role() is not null));

create function public.official_reposts(member_id uuid default null) returns table(post_id uuid,display_name text) language sql stable security definer set search_path='' as $$
 select e.post_id,p.display_name from public.official_engagements e join public.profiles p on p.id=e.user_id
 where auth.uid() is not null and e.kind='repost' and private.official_visible(e.post_id) and not private.blocked(auth.uid(),e.user_id)
 and (case when member_id is not null then e.user_id=member_id else e.user_id=auth.uid() or private.connected(auth.uid(),e.user_id) or exists(select 1 from public.follows f where f.follower=auth.uid() and f.following=e.user_id) end)
 order by e.created_at desc limit 100
$$;
revoke all on function public.official_reposts(uuid) from public;grant execute on function public.official_reposts(uuid) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('worksays-official','worksays-official',false,52428800,array['image/jpeg','image/png','image/webp','video/mp4','video/webm','text/vtt']);
create policy official_storage_read on storage.objects for select to anon,authenticated using(bucket_id='worksays-official' and exists(select 1 from public.official_media where path=storage.objects.name and private.official_visible(post_id)));
create policy official_storage_staff_read on storage.objects for select to authenticated using(bucket_id='worksays-official' and private.content_role() is not null);
create policy official_storage_upload on storage.objects for insert to authenticated with check(bucket_id='worksays-official' and private.content_role() is not null and (storage.foldername(name))[1]=auth.uid()::text);
-- Immutable storage objects; attaching/archiving controls public availability.

create function public.official_stats(pid uuid default null) returns jsonb language plpgsql stable security definer set search_path='' as $$ begin
 if pid is not null and not private.official_visible(pid) and private.content_role() is null then return '{}'::jsonb;end if;
 return jsonb_build_object('followers',(select count(*) from public.official_follows),'likes',(select count(*) from public.official_engagements where post_id=pid and kind='like'),'saves',(select count(*) from public.official_engagements where post_id=pid and kind='save'),'reposts',(select count(*) from public.official_engagements where post_id=pid and kind='repost'),'comments',(select count(*) from public.official_comments where post_id=pid and not hidden),'votes',(select coalesce(jsonb_object_agg(choice,n),'{}') from (select choice,count(*) n from public.official_votes where post_id=pid group by choice) v));end $$;
revoke all on function public.official_stats(uuid) from public; grant execute on function public.official_stats(uuid) to anon,authenticated;

create function public.record_content_event(pid uuid,visitor uuid,event_kind text,event_language text default 'en',watch_seconds integer default 0) returns void language plpgsql security definer set search_path='' as $$
 begin
 if visitor is null or event_kind not in ('impression','profile_visit','video_view','watch','share','link','join') or (pid is null and event_kind<>'profile_visit') or (pid is not null and not private.official_visible(pid)) then return;end if;
 perform pg_advisory_xact_lock(hashtextextended(visitor::text,0));
 if (select count(*) from private.content_events where session_id=visitor and created_at>now()-interval '1 minute')>=30 then return;end if;
 if exists(select 1 from private.content_events where session_id=visitor and post_id is not distinct from pid and kind=event_kind and created_at>now()-case when event_kind='watch' then interval '30 seconds' else interval '1 day' end) then return;end if;
 insert into private.content_events(post_id,session_id,kind,seconds,language) values(pid,visitor,event_kind,case when event_kind='watch' then greatest(0,least(watch_seconds,30)) else 0 end,left(event_language,10));
 end $$;
revoke all on function public.record_content_event(uuid,uuid,text,text,integer) from public;grant execute on function public.record_content_event(uuid,uuid,text,text,integer) to anon,authenticated;
create function public.attribute_content_registration(pid uuid) returns void language plpgsql security definer set search_path='' as $$ begin
 if auth.uid() is null or not private.official_visible(pid) or not exists(select 1 from public.profiles where id=auth.uid() and created_at>now()-interval '7 days') then return;end if;
 insert into private.content_registrations(user_id,post_id,campaign) select auth.uid(),id,campaign from public.official_posts where id=pid on conflict(user_id) do nothing;end $$;
revoke all on function public.attribute_content_registration(uuid) from public;grant execute on function public.attribute_content_registration(uuid) to authenticated;

create function public.content_team() returns table(user_id uuid,display_name text,role text) language plpgsql stable security definer set search_path='' as $$ begin
 if private.content_role()<>'administrator' or private.content_role() is null then raise exception 'Administrator required';end if;
 return query select s.user_id,p.display_name,s.role from private.content_staff s join public.profiles p on p.id=s.user_id;end $$;
create function public.manage_content_staff(member_id uuid,new_role text) returns void language plpgsql security definer set search_path='' as $$ begin
 if private.content_role() is distinct from 'administrator' then raise exception 'Administrator required';end if;
 if member_id=auth.uid() then raise exception 'Ask another administrator to change your role';end if;
 if new_role='remove' then delete from private.content_staff where user_id=member_id;
 else insert into private.content_staff(user_id,role) values(member_id,new_role) on conflict(user_id) do update set role=excluded.role;end if;end $$;
revoke all on function public.content_team(),public.manage_content_staff(uuid,text) from public;
grant execute on function public.content_team(),public.manage_content_staff(uuid,text) to authenticated;

create function public.content_analytics(since_date date,until_date date) returns jsonb language plpgsql stable security definer set search_path='' as $$
 declare result jsonb;begin
 if private.content_role() is null then raise exception 'Content staff required';end if;
 if until_date<since_date or until_date-since_date>366 then raise exception 'Choose a date range of up to one year';end if;
 select jsonb_build_object(
 'followers',(select count(*) from public.official_follows),
 'new_followers',(select count(*) from public.official_follows where created_at>=since_date and created_at<until_date+1),
 'events',coalesce((select jsonb_object_agg(kind,n) from (select kind,count(*) n from private.content_events where created_at>=since_date and created_at<until_date+1 group by kind) s),'{}'),
 'reach',(select count(distinct session_id) from private.content_events where kind='impression' and created_at>=since_date and created_at<until_date+1),
 'watch_seconds',(select coalesce(sum(seconds),0) from private.content_events where created_at>=since_date and created_at<until_date+1),
 'registrations',(select count(*) from private.content_registrations where created_at>=since_date and created_at<until_date+1),
 'engagements',coalesce((select jsonb_object_agg(kind,n) from (select kind,count(*) n from public.official_engagements where created_at>=since_date and created_at<until_date+1 group by kind) s),'{}'),
 'comments',(select count(*) from public.official_comments where not hidden and created_at>=since_date and created_at<until_date+1),
 'languages',coalesce((select jsonb_object_agg(language,n) from (select language,count(*) n from private.content_events where created_at>=since_date and created_at<until_date+1 group by language) s),'{}'),
 'skills',coalesce((select jsonb_object_agg(skill,n) from (select unnest(p.skills) skill,count(*) n from public.official_follows f join public.profiles p on p.id=f.user_id group by skill) s),'{}'),
 'daily_followers',coalesce((select jsonb_agg(s) from (select created_at::date as "day",count(*) followers from public.official_follows where created_at>=since_date and created_at<until_date+1 group by "day" order by "day") s),'[]'),
 'top_posts',coalesce((select jsonb_agg(s) from (select p.id,p.title,count(e.id) impressions from public.official_posts p join private.content_events e on e.post_id=p.id and e.kind='impression' where e.created_at>=since_date and e.created_at<until_date+1 group by p.id order by impressions desc limit 20) s),'[]')
 ) into result;return result;end $$;
revoke all on function public.content_analytics(date,date) from public;grant execute on function public.content_analytics(date,date) to authenticated;
create function public.content_audit_log() returns table(id bigint,actor_id uuid,action text,record_id text,created_at timestamptz) language plpgsql stable security definer set search_path='' as $$ begin
 if private.content_role() is distinct from 'administrator' then raise exception 'Administrator required';end if;
 return query select a.id,a.actor_id,a.action,a.record_id,a.created_at from private.content_audit a order by a.id desc limit 200;end $$;
revoke all on function public.content_audit_log() from public;grant execute on function public.content_audit_log() to authenticated;

create function private.notify_official() returns trigger language plpgsql security definer set search_path='' as $$ begin
 if tg_table_name='official_posts' then
  if new.state='published' and (tg_op='INSERT' or old.published_at is null) then
   insert into public.notifications(user_id,title,body,href) select user_id,'WorkSays published a new update',left(coalesce(nullif(new.title,''),new.body),120),'/worksays/posts/'||new.id from public.official_follows where not muted and (new.kind<>'newsletter' or newsletter);
  end if;
 elsif tg_table_name='official_messages' and new.from_staff then
  insert into public.notifications(user_id,title,body,href) values(new.user_id,'WorkSays replied','Read your reply from the official WorkSays team.','/messages?official=1');
 end if;return new;end $$;
revoke all on function private.notify_official() from public;
create trigger official_publish_notice after insert or update on public.official_posts for each row execute function private.notify_official();
create trigger official_message_notice after insert on public.official_messages for each row execute function private.notify_official();
create function private.publish_due_content() returns integer language plpgsql security definer set search_path='' as $$ declare n integer;begin
 update public.official_posts set state='published' where state='scheduled' and publish_at<=now();get diagnostics n=row_count;
 delete from private.content_events where created_at<now()-interval '90 days';return n;end $$;
revoke all on function private.publish_due_content() from public,anon,authenticated;
commit;
