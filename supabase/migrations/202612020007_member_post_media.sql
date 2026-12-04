begin;
alter table public.posts add column media_path text;
alter table public.posts add column media_type text;
alter table public.posts add constraint member_media_valid check (
 (media_path is null and media_type is null) or
 (media_path is not null and media_type is not null and media_type in ('image/jpeg','image/png','image/webp','video/mp4','video/webm')
 and split_part(media_path,'/',1)=author_id::text and length(media_path)<300)
);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('worksays-posts','worksays-posts',false,52428800,array['image/jpeg','image/png','image/webp','video/mp4','video/webm']);
create policy member_post_upload on storage.objects for insert to authenticated
with check(bucket_id='worksays-posts' and (storage.foldername(name))[1]=auth.uid()::text);
create policy member_post_media_read on storage.objects for select to authenticated
using(bucket_id='worksays-posts' and ((storage.foldername(name))[1]=auth.uid()::text or exists(select 1 from public.posts p where p.media_path=name)));
create policy member_post_media_delete on storage.objects for delete to authenticated
using(bucket_id='worksays-posts' and (storage.foldername(name))[1]=auth.uid()::text);
commit;

