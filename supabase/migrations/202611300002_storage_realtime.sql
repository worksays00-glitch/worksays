begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('worksays-avatars','worksays-avatars',false,10485760,array['image/jpeg','image/png','image/webp']),
 ('worksays-portfolios','worksays-portfolios',false,10485760,array['image/jpeg','image/png','image/webp']),
 ('worksays-verification','worksays-verification',false,10485760,array['application/pdf','image/jpeg','image/png']) on conflict(id) do nothing;
create policy worksays_media_read on storage.objects for select to authenticated using(bucket_id in ('worksays-avatars','worksays-portfolios'));
create policy worksays_document_read on storage.objects for select to authenticated using(bucket_id='worksays-verification' and ((storage.foldername(name))[1]=(select auth.uid())::text or private.is_admin()));
create policy worksays_upload on storage.objects for insert to authenticated with check(bucket_id in ('worksays-avatars','worksays-portfolios','worksays-verification') and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy worksays_media_delete on storage.objects for delete to authenticated using(bucket_id in ('worksays-avatars','worksays-portfolios') and (storage.foldername(name))[1]=(select auth.uid())::text);
-- Documents are immutable after submission. Retention/deletion is an audited admin operation.
alter publication supabase_realtime add table public.messages,public.notifications,public.connections;
commit;
