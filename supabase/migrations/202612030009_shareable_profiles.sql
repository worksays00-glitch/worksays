begin;
alter table public.profiles add column experience_years integer check(experience_years between 0 and 80);
alter table public.profiles add column public_profile boolean not null default false;
grant update(experience_years,public_profile) on public.profiles to authenticated;
create function public.worker_profile(worker_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',p.id,'display_name',p.display_name,'headline',p.headline,
 'city',p.city,'about',p.about,'skills',p.skills,'experience_years',p.experience_years,
 'avatar_path',p.avatar_path,'available',p.available,
 'posts',coalesce((select jsonb_agg(to_jsonb(w)) from
 (select id,author_id,body,visibility,created_at,media_path,media_type from public.posts
 where author_id=p.id and visibility='everyone' order by created_at desc limit 30) w),'[]'::jsonb))
 from public.profiles p where p.id=worker_id and p.public_profile
 and (auth.uid() is null or not private.blocked(auth.uid(),p.id));
$$;
revoke all on function public.worker_profile(uuid) from public;
grant execute on function public.worker_profile(uuid) to anon,authenticated;
create function public.is_shared_avatar(object_name text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles where public_profile and avatar_path=object_name);
$$;
revoke all on function public.is_shared_avatar(text) from public;
grant execute on function public.is_shared_avatar(text) to anon;
create policy shared_avatar_read on storage.objects for select to anon
using(bucket_id='worksays-avatars' and public.is_shared_avatar(name));
commit;

