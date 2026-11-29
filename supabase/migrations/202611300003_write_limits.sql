begin;
-- Enforce write budgets in the database, including direct Data API calls.
create function private.limit_member_writes() returns trigger language plpgsql security definer set search_path='' as $$
declare recent_count integer; owner_column text:=tg_argv[0]; maximum integer:=tg_argv[1]::integer; member_id uuid:=auth.uid();
begin
 new.created_at:=now();
 if member_id is null then return new;end if;
 perform pg_advisory_xact_lock(hashtextextended(tg_table_name||member_id::text,0));
 execute format('select count(*) from public.%I where %I=$1 and created_at>now()-interval ''1 minute''',tg_table_name,owner_column) into recent_count using member_id;
 if recent_count>=maximum then raise exception 'Too many requests. Please wait a minute before trying again.';end if;
 return new;
end $$;
revoke all on function private.limit_member_writes() from public;
create trigger posts_budget before insert on public.posts for each row execute function private.limit_member_writes('author_id','10');
create trigger comments_budget before insert on public.comments for each row execute function private.limit_member_writes('author_id','30');
create trigger messages_budget before insert on public.messages for each row execute function private.limit_member_writes('sender_id','60');
create trigger applications_budget before insert on public.applications for each row execute function private.limit_member_writes('applicant_id','20');
create trigger bookings_budget before insert on public.bookings for each row execute function private.limit_member_writes('customer_id','10');
create trigger verification_budget before insert on public.verification_requests for each row execute function private.limit_member_writes('user_id','5');
create trigger reports_budget before insert on public.reports for each row execute function private.limit_member_writes('reporter_id','5');
create trigger support_budget before insert on public.support_tickets for each row execute function private.limit_member_writes('user_id','5');
commit;
