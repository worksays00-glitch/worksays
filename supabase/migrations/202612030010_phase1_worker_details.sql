-- Phase 1 staging migration. Do not apply to production without separate approval.
begin;
alter table public.profiles add column experience_years integer check(experience_years between 0 and 80);
alter table public.profiles add column rate_amount numeric check(rate_amount between 0 and 1000000);
alter table public.profiles add column rate_unit text not null default 'day' check(rate_unit in ('day','job'));
grant update(experience_years,rate_amount,rate_unit) on public.profiles to authenticated;
alter table public.posts add column trade_tag text check(length(trade_tag) between 1 and 60);
grant update(trade_tag) on public.posts to authenticated;
alter table public.posts drop constraint member_media_valid;
alter table public.posts add constraint member_media_valid check (
 (media_path is null and media_type is null) or
 (media_path is not null and media_type is not null and media_type in ('image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime')
 and split_part(media_path,'/',1)=author_id::text and length(media_path)<300)
);
update storage.buckets set allowed_mime_types=array['image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime'] where id='worksays-posts';
-- Existing accounts, roles, rates, posts and RLS remain intact. No anonymous grants.
commit;

