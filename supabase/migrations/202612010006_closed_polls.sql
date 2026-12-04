-- Keep closed published polls editable without reopening voting.
create or replace function private.guard_official_post() returns trigger language plpgsql security definer set search_path='' as $$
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
  if new.kind='poll' and (cardinality(new.poll_options)<2 or new.poll_ends_at is null or (new.poll_ends_at<=coalesce(new.publish_at,now()) and not (tg_op='UPDATE' and old.state='published' and new.state='published' and new.poll_ends_at is not distinct from old.poll_ends_at and new.publish_at is not distinct from old.publish_at))) then raise exception 'Poll needs 2–8 options and a future closing time'; end if;
  if new.kind in ('images','video','before_after','banner') and not exists(select 1 from public.official_media where post_id=new.id and purpose='attachment') then raise exception 'Upload media before publishing'; end if;
 end if;
 for item in select * from jsonb_each(new.translations) loop
  if item.key !~ '^[a-z]{2,3}(-[A-Za-z]{2,4})?$' or jsonb_typeof(item.value)<>'object' or coalesce(length(item.value->>'body'),0)>30000 or coalesce(length(item.value->>'title'),0)>180 then raise exception 'Invalid translation'; end if;
 end loop;
 if new.state='published' then new.published_at:=coalesce(case when tg_op='UPDATE' then old.published_at end,now());
 else new.published_at:=case when tg_op='UPDATE' then old.published_at end; end if;
 return new; end $$;
revoke all on function private.guard_official_post() from public;
