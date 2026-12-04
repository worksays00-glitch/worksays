begin;
-- Preserve existing 'public' = members-only posts. Guest sharing is explicit.
alter table public.posts drop constraint posts_visibility_check;
alter table public.posts add constraint posts_visibility_check check(visibility in ('public','connections','everyone'));
alter policy posts_read on public.posts to authenticated using(not private.blocked((select auth.uid()),author_id) and (visibility in ('public','everyone') or author_id=(select auth.uid()) or private.connected((select auth.uid()),author_id)));
create function public.explore_work(page_offset integer default 0, search_text text default '') returns table(
 id uuid, author_id uuid, body text, visibility text, created_at timestamptz,
 media_path text, media_type text, display_name text, headline text,
 likes bigint, comments bigint
) language sql stable security definer set search_path='' as $$
 select p.id,p.author_id,p.body,p.visibility,p.created_at,p.media_path,p.media_type,
 pr.display_name,pr.headline,
 (select count(*) from public.reactions r where r.post_id=p.id),
 (select count(*) from public.comments c where c.post_id=p.id)
 from public.posts p join public.profiles pr on pr.id=p.author_id
 where p.visibility='everyone'
 and (auth.uid() is null or not private.blocked(auth.uid(),p.author_id))
 and (coalesce(search_text,'')='' or p.body ilike '%'||left(search_text,100)||'%' or pr.display_name ilike '%'||left(search_text,100)||'%' or pr.headline ilike '%'||left(search_text,100)||'%')
 order by p.created_at desc,p.id desc limit 20 offset greatest(0,least(coalesce(page_offset,0),10000));
$$;
revoke all on function public.explore_work(integer,text) from public;
grant execute on function public.explore_work(integer,text) to anon,authenticated;
create function public.is_guest_work_media(object_name text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.posts p where p.media_path=object_name and p.visibility='everyone');
$$;
revoke all on function public.is_guest_work_media(text) from public;
grant execute on function public.is_guest_work_media(text) to anon;
create policy guest_work_media_read on storage.objects for select to anon
using(bucket_id='worksays-posts' and public.is_guest_work_media(name));
-- No anonymous table writes or access to profiles, messages, private posts or documents.
commit;

