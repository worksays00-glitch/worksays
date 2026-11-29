-- WorkSays only. Apply to the explicitly selected WorkSays project.
begin;
create extension if not exists pgcrypto;
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.profiles (
 id uuid primary key references auth.users on delete cascade,
 display_name text not null check(length(display_name) between 2 and 80),
 account_type text not null default 'worker' check(account_type in ('worker','employer','customer')),
 headline text not null default '' check(length(headline)<=160), city text not null default '' check(length(city)<=80),
 about text not null default '' check(length(about)<=3000), skills text[] not null default '{}',
 available boolean not null default true, daily_rate numeric not null default 0 check(daily_rate between 0 and 1000000),
 avatar_path text, cover_path text, language text not null default 'en',
 created_at timestamptz not null default now(), check(cardinality(skills)<=20)
);
create table private.admin_users(user_id uuid primary key references auth.users on delete cascade);
create function private.is_admin() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from private.admin_users where user_id=(select auth.uid())) $$;
revoke all on function private.is_admin() from public; grant execute on function private.is_admin() to authenticated;
create function public.create_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.profiles(id,display_name) values(new.id,left(coalesce(nullif(new.raw_user_meta_data->>'display_name',''),'WorkSays member'),80)); return new; end $$;
revoke all on function public.create_profile() from public;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.create_profile();

create table public.connections(id uuid primary key default gen_random_uuid(), requester uuid not null references public.profiles on delete cascade, recipient uuid not null references public.profiles on delete cascade, status text not null default 'pending' check(status in ('pending','accepted','rejected')), created_at timestamptz not null default now(),check(requester<>recipient));
create unique index connections_pair on public.connections(least(requester,recipient),greatest(requester,recipient));
create function private.connected(a uuid,b uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.connections where status='accepted' and ((requester=a and recipient=b) or (requester=b and recipient=a))) $$;
revoke all on function private.connected(uuid,uuid) from public; grant execute on function private.connected(uuid,uuid) to authenticated;
create table public.follows(follower uuid not null references public.profiles on delete cascade,following uuid not null references public.profiles on delete cascade,primary key(follower,following),check(follower<>following));
create table public.blocks(blocker uuid not null references public.profiles on delete cascade,blocked uuid not null references public.profiles on delete cascade,primary key(blocker,blocked),check(blocker<>blocked));
create function private.blocked(a uuid,b uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.blocks where (blocker=a and blocked=b) or (blocker=b and blocked=a)) $$;
revoke all on function private.blocked(uuid,uuid) from public; grant execute on function private.blocked(uuid,uuid) to authenticated;
create table public.posts(id uuid primary key default gen_random_uuid(),author_id uuid not null references public.profiles on delete cascade,body text not null check(length(trim(body)) between 1 and 5000),visibility text not null default 'public' check(visibility in ('public','connections')),created_at timestamptz not null default now());
create table public.reactions(post_id uuid not null references public.posts on delete cascade,user_id uuid not null references public.profiles on delete cascade,primary key(post_id,user_id));
create table public.comments(id uuid primary key default gen_random_uuid(),post_id uuid not null references public.posts on delete cascade,author_id uuid not null references public.profiles on delete cascade,body text not null check(length(trim(body)) between 1 and 2000),created_at timestamptz not null default now());
create table public.saved_posts(user_id uuid not null references public.profiles on delete cascade,post_id uuid not null references public.posts on delete cascade,primary key(user_id,post_id));
create table public.jobs(id uuid primary key default gen_random_uuid(),employer_id uuid not null references public.profiles on delete cascade,title text not null check(length(title) between 4 and 120),company_name text not null check(length(company_name) between 2 and 120),city text not null check(length(city) between 2 and 80),description text not null check(length(description) between 20 and 6000),salary_min numeric not null check(salary_min>=0),salary_max numeric not null check(salary_max>=salary_min),job_type text not null check(job_type in ('Full-time','Part-time','Contract','Daily wage','Apprenticeship')),status text not null default 'open' check(status in ('open','paused','closed')),created_at timestamptz not null default now());
create table public.applications(id uuid primary key default gen_random_uuid(),job_id uuid not null references public.jobs on delete cascade,applicant_id uuid not null references public.profiles on delete cascade,cover_note text not null default '' check(length(cover_note)<=3000),status text not null default 'applied' check(status in ('applied','shortlisted','interview','offered','hired','rejected','withdrawn')),created_at timestamptz not null default now(),unique(job_id,applicant_id));
create table public.saved_jobs(user_id uuid not null references public.profiles on delete cascade,job_id uuid not null references public.jobs on delete cascade,primary key(user_id,job_id));
create table public.conversations(id uuid primary key default gen_random_uuid(),created_at timestamptz not null default now());
create table public.conversation_members(conversation_id uuid not null references public.conversations on delete cascade,user_id uuid not null references public.profiles on delete cascade,last_read_at timestamptz,primary key(conversation_id,user_id));
create function private.member_of(cid uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.conversation_members where conversation_id=cid and user_id=(select auth.uid())) $$;
revoke all on function private.member_of(uuid) from public;grant execute on function private.member_of(uuid) to authenticated;
create table public.messages(id uuid primary key default gen_random_uuid(),conversation_id uuid not null references public.conversations on delete cascade,sender_id uuid not null references public.profiles on delete cascade,body text not null check(length(trim(body)) between 1 and 5000),created_at timestamptz not null default now());
create function public.start_conversation(other_user uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare cid uuid; me uuid:=auth.uid();
begin
 if me is null or me=other_user or private.blocked(me,other_user) then raise exception 'Conversation not permitted'; end if;
 -- Serialize creation for this pair, preventing duplicate conversations under concurrent requests.
 perform pg_advisory_xact_lock(hashtextextended(least(me,other_user)::text||greatest(me,other_user)::text,0));
 select c.id into cid from public.conversations c where exists(select 1 from public.conversation_members m where m.conversation_id=c.id and m.user_id=me) and exists(select 1 from public.conversation_members m where m.conversation_id=c.id and m.user_id=other_user) and (select count(*) from public.conversation_members m where m.conversation_id=c.id)=2 limit 1;
 if cid is null then insert into public.conversations default values returning id into cid;insert into public.conversation_members values(cid,me,null),(cid,other_user,null);end if;return cid;
end $$;
revoke all on function public.start_conversation(uuid) from public;grant execute on function public.start_conversation(uuid) to authenticated;
create table public.notifications(id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles on delete cascade,title text not null,body text not null default '',href text not null default '/',read_at timestamptz,created_at timestamptz not null default now());
create table public.services(id uuid primary key default gen_random_uuid(),worker_id uuid not null references public.profiles on delete cascade,title text not null check(length(title) between 4 and 120),description text not null check(length(description) between 10 and 3000),city text not null,price numeric not null check(price>=0),active boolean not null default true,created_at timestamptz not null default now());
create table public.bookings(id uuid primary key default gen_random_uuid(),service_id uuid not null references public.services,customer_id uuid not null references public.profiles,worker_id uuid not null references public.profiles,description text not null check(length(trim(description)) between 10 and 3000),scheduled_date date not null,status text not null default 'requested' check(status in ('requested','accepted','in_progress','completed','cancelled','disputed')),created_at timestamptz not null default now(),check(customer_id<>worker_id));
create function public.guard_booking() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' then
   if new.status<>'requested' or new.scheduled_date<current_date or not exists(select 1 from public.services where id=new.service_id and worker_id=new.worker_id and active) then raise exception 'Invalid booking request';end if;
 else
   if (new.service_id,new.customer_id,new.worker_id,new.description,new.scheduled_date) is distinct from (old.service_id,old.customer_id,old.worker_id,old.description,old.scheduled_date) then raise exception 'Booking details are immutable';end if;
   if not ((old.status='requested' and new.status in ('accepted','cancelled')) or (old.status='accepted' and new.status in ('in_progress','cancelled')) or (old.status='in_progress' and new.status in ('completed','disputed'))) then raise exception 'Invalid booking transition';end if;
   if new.status in ('accepted','in_progress') and auth.uid()<>old.worker_id then raise exception 'Worker action required';end if;
   if new.status='completed' and auth.uid()<>old.customer_id then raise exception 'Customer confirms completion';end if;
 end if;return new;
end $$;
create trigger booking_state before insert or update on public.bookings for each row execute function public.guard_booking();
create table public.reviews(id uuid primary key default gen_random_uuid(),booking_id uuid unique not null references public.bookings,author_id uuid not null references public.profiles,rating integer not null check(rating between 1 and 5),body text not null check(length(body) between 10 and 2000),created_at timestamptz not null default now());
create table public.verification_requests(id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles on delete cascade,document_path text not null,kind text not null check(kind in ('identity','skill','license','company')),status text not null default 'pending' check(status in ('pending','approved','rejected')),review_note text not null default '',created_at timestamptz not null default now());
create table public.reports(id uuid primary key default gen_random_uuid(),reporter_id uuid not null references public.profiles,target_type text not null check(target_type in ('post','profile','job','booking')),target_id uuid not null,reason text not null check(length(reason) between 10 and 2000),status text not null default 'open' check(status in ('open','reviewed','dismissed')),created_at timestamptz not null default now());
create table public.support_tickets(id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles,subject text not null check(length(subject) between 4 and 160),body text not null check(length(body) between 10 and 5000),status text not null default 'open' check(status in ('open','resolved')),created_at timestamptz not null default now());
create table public.portfolios(id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles on delete cascade,title text not null check(length(title) between 4 and 160),description text not null default '',image_path text,created_at timestamptz not null default now());
create table public.platform_settings(key text primary key,value jsonb not null);
create table public.audit_logs(id bigint generated always as identity primary key,actor_id uuid references public.profiles,action text not null,record_id text not null,created_at timestamptz not null default now());

-- Every public table is RLS protected, with no anonymous access to member data.
do $$ declare t text;begin foreach t in array array['profiles','connections','follows','blocks','posts','reactions','comments','saved_posts','jobs','applications','saved_jobs','conversations','conversation_members','messages','notifications','services','bookings','reviews','verification_requests','reports','support_tickets','portfolios','platform_settings','audit_logs'] loop execute format('alter table public.%I enable row level security',t);execute format('revoke all on public.%I from anon, authenticated',t);end loop;end $$;
grant select on all tables in schema public to authenticated;
grant insert,delete on public.connections,public.follows,public.blocks,public.posts,public.reactions,public.comments,public.saved_posts,public.jobs,public.applications,public.saved_jobs,public.services,public.bookings,public.reviews,public.verification_requests,public.reports,public.support_tickets,public.portfolios to authenticated;
grant update(display_name,account_type,headline,city,about,skills,available,daily_rate,avatar_path,cover_path,language) on public.profiles to authenticated;
grant update(status) on public.connections,public.applications,public.bookings,public.reports,public.support_tickets to authenticated;
grant update(body,visibility) on public.posts to authenticated;
grant update(title,company_name,city,description,salary_min,salary_max,job_type,status) on public.jobs to authenticated;
grant update(last_read_at) on public.conversation_members to authenticated;
grant insert on public.messages to authenticated;
grant update(read_at) on public.notifications to authenticated;
grant update(title,description,city,price,active) on public.services to authenticated;
grant update(status,review_note) on public.verification_requests to authenticated;
grant update(title,description,image_path) on public.portfolios to authenticated;
grant insert,update on public.platform_settings to authenticated;

create policy profiles_read on public.profiles for select to authenticated using(not private.blocked((select auth.uid()),id));
create policy profiles_edit on public.profiles for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));
create policy connections_read on public.connections for select to authenticated using((select auth.uid()) in (requester,recipient));
create policy connections_send on public.connections for insert to authenticated with check(requester=(select auth.uid()) and status='pending' and not private.blocked(requester,recipient));
create policy connections_respond on public.connections for update to authenticated using(recipient=(select auth.uid()) and status='pending') with check(recipient=(select auth.uid()) and status in ('accepted','rejected'));
create policy connections_remove on public.connections for delete to authenticated using((select auth.uid()) in (requester,recipient));
create policy follows_read on public.follows for select to authenticated using(true);
create policy follows_own on public.follows for all to authenticated using(follower=(select auth.uid())) with check(follower=(select auth.uid()) and not private.blocked(follower,following));
create policy blocks_own on public.blocks for all to authenticated using(blocker=(select auth.uid())) with check(blocker=(select auth.uid()));
create policy posts_read on public.posts for select to authenticated using(not private.blocked((select auth.uid()),author_id) and (visibility='public' or author_id=(select auth.uid()) or private.connected((select auth.uid()),author_id)));
create policy posts_own on public.posts for all to authenticated using(author_id=(select auth.uid())) with check(author_id=(select auth.uid()));
create policy reactions_read on public.reactions for select to authenticated using(exists(select 1 from public.posts where id=post_id));
create policy reactions_add on public.reactions for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.posts where id=post_id));
create policy reactions_remove on public.reactions for delete to authenticated using(user_id=(select auth.uid()));
create policy comments_read on public.comments for select to authenticated using(exists(select 1 from public.posts where id=post_id));
create policy comments_add on public.comments for insert to authenticated with check(author_id=(select auth.uid()) and exists(select 1 from public.posts where id=post_id));
create policy comments_remove on public.comments for delete to authenticated using(author_id=(select auth.uid()));
create policy saved_posts_own on public.saved_posts for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()) and exists(select 1 from public.posts where id=post_id));
create policy jobs_read on public.jobs for select to authenticated using(status='open' or employer_id=(select auth.uid()));
create policy jobs_own on public.jobs for all to authenticated using(employer_id=(select auth.uid())) with check(employer_id=(select auth.uid()) and exists(select 1 from public.profiles where id=(select auth.uid()) and account_type='employer'));
create policy applications_read on public.applications for select to authenticated using(applicant_id=(select auth.uid()) or exists(select 1 from public.jobs where id=job_id and employer_id=(select auth.uid())));
create policy applications_add on public.applications for insert to authenticated with check(applicant_id=(select auth.uid()) and status='applied' and exists(select 1 from public.jobs where id=job_id and status='open' and employer_id<>(select auth.uid())));
create policy applications_update on public.applications for update to authenticated using(applicant_id=(select auth.uid()) or exists(select 1 from public.jobs where id=job_id and employer_id=(select auth.uid()))) with check((applicant_id=(select auth.uid()) and status='withdrawn') or exists(select 1 from public.jobs where id=job_id and employer_id=(select auth.uid())));
create function public.guard_application() returns trigger language plpgsql set search_path='' as $$ begin if not ((new.status='withdrawn' and old.status not in ('hired','rejected','withdrawn')) or (old.status='applied' and new.status in ('shortlisted','rejected')) or (old.status='shortlisted' and new.status in ('interview','rejected')) or (old.status='interview' and new.status in ('offered','rejected')) or (old.status='offered' and new.status in ('hired','rejected'))) then raise exception 'Invalid application transition';end if;return new;end $$;
create trigger application_state before update on public.applications for each row execute function public.guard_application();
create policy saved_jobs_own on public.saved_jobs for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()) and exists(select 1 from public.jobs where id=job_id));
create policy conversations_read on public.conversations for select to authenticated using(private.member_of(id));
create policy members_read on public.conversation_members for select to authenticated using(private.member_of(conversation_id));
create policy members_update on public.conversation_members for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy messages_read on public.messages for select to authenticated using(private.member_of(conversation_id));
create policy messages_send on public.messages for insert to authenticated with check(sender_id=(select auth.uid()) and private.member_of(conversation_id) and not exists(select 1 from public.conversation_members m where m.conversation_id=messages.conversation_id and private.blocked((select auth.uid()),m.user_id)));
create policy notifications_own on public.notifications for select to authenticated using(user_id=(select auth.uid()));
create policy notifications_read on public.notifications for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy services_read on public.services for select to authenticated using(active or worker_id=(select auth.uid()));
create policy services_own on public.services for all to authenticated using(worker_id=(select auth.uid())) with check(worker_id=(select auth.uid()) and exists(select 1 from public.profiles where id=(select auth.uid()) and account_type='worker'));
create policy bookings_read on public.bookings for select to authenticated using((select auth.uid()) in (customer_id,worker_id));
create policy bookings_add on public.bookings for insert to authenticated with check(customer_id=(select auth.uid()) and status='requested');
create policy bookings_update on public.bookings for update to authenticated using((select auth.uid()) in (customer_id,worker_id)) with check((select auth.uid()) in (customer_id,worker_id));
create policy reviews_read on public.reviews for select to authenticated using(true);
create policy reviews_add on public.reviews for insert to authenticated with check(author_id=(select auth.uid()) and exists(select 1 from public.bookings where id=booking_id and customer_id=(select auth.uid()) and status='completed'));
create policy verification_read on public.verification_requests for select to authenticated using(user_id=(select auth.uid()) or private.is_admin());
create policy verification_add on public.verification_requests for insert to authenticated with check(user_id=(select auth.uid()) and status='pending' and review_note='' and split_part(document_path,'/',1)=(select auth.uid())::text);
create policy verification_admin on public.verification_requests for update to authenticated using(private.is_admin()) with check(private.is_admin());
create policy reports_read on public.reports for select to authenticated using(reporter_id=(select auth.uid()) or private.is_admin());
create policy reports_add on public.reports for insert to authenticated with check(reporter_id=(select auth.uid()) and status='open');
create policy reports_review on public.reports for update to authenticated using(private.is_admin()) with check(private.is_admin());
create policy tickets_read on public.support_tickets for select to authenticated using(user_id=(select auth.uid()) or private.is_admin());
create policy tickets_add on public.support_tickets for insert to authenticated with check(user_id=(select auth.uid()) and status='open');
create policy tickets_review on public.support_tickets for update to authenticated using(private.is_admin()) with check(private.is_admin());
create policy portfolios_read on public.portfolios for select to authenticated using(true);
create policy portfolios_own on public.portfolios for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy settings_read on public.platform_settings for select to authenticated using(true);
create policy settings_admin on public.platform_settings for all to authenticated using(private.is_admin()) with check(private.is_admin());
create policy audit_admin on public.audit_logs for select to authenticated using(private.is_admin());
create function public.admin_status() returns boolean language sql stable security definer set search_path='' as $$ select private.is_admin() $$;
revoke all on function public.admin_status() from public;grant execute on function public.admin_status() to authenticated;
create function public.audit_review() returns trigger language plpgsql security definer set search_path='' as $$ begin insert into public.audit_logs(actor_id,action,record_id) values(auth.uid(),tg_table_name||':'||tg_op,new.id::text);return new;end $$;
revoke all on function public.audit_review() from public;
create trigger audit_verification after update on public.verification_requests for each row execute function public.audit_review();
create trigger audit_report after update on public.reports for each row execute function public.audit_review();
create function public.notify_activity() returns trigger language plpgsql security definer set search_path='' as $$
declare recipient uuid;begin
 if tg_table_name='connections' then insert into public.notifications(user_id,title,body,href) values(new.recipient,'New connection request','A professional would like to join your network.','/network');
 elsif tg_table_name='messages' then insert into public.notifications(user_id,title,body,href) select user_id,'New message','You have a new private message.','/messages' from public.conversation_members where conversation_id=new.conversation_id and user_id<>new.sender_id;
 elsif tg_table_name='applications' then select employer_id into recipient from public.jobs where id=new.job_id;insert into public.notifications(user_id,title,body,href) values(recipient,'New job application','Review a new candidate in your hiring dashboard.','/employer');
 elsif tg_table_name='bookings' then insert into public.notifications(user_id,title,body,href) values(new.worker_id,'New booking request','Review the service request.','/bookings');end if;return new;end $$;
revoke all on function public.notify_activity() from public;
create trigger notify_connection after insert on public.connections for each row execute function public.notify_activity();
create trigger notify_message after insert on public.messages for each row execute function public.notify_activity();
create trigger notify_application after insert on public.applications for each row execute function public.notify_activity();
create trigger notify_booking after insert on public.bookings for each row execute function public.notify_activity();

create index posts_created on public.posts(created_at desc);create index posts_author on public.posts(author_id);
create index comments_post on public.comments(post_id,created_at);create index reactions_user on public.reactions(user_id);
create index jobs_search on public.jobs using gin(to_tsvector('english',title||' '||city||' '||description));
create index jobs_employer on public.jobs(employer_id);create index applications_applicant on public.applications(applicant_id);
create index connections_recipient on public.connections(recipient,status);create index connections_requester on public.connections(requester,status);
create index members_user on public.conversation_members(user_id);create index messages_conversation on public.messages(conversation_id,created_at);
create index notifications_user on public.notifications(user_id,created_at desc);create index services_worker on public.services(worker_id);
create index bookings_customer on public.bookings(customer_id);create index bookings_worker on public.bookings(worker_id);
create index verification_user on public.verification_requests(user_id);create index portfolios_user on public.portfolios(user_id);
commit;
