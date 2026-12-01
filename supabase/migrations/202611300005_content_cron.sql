-- Run on the selected hosted WorkSays PostgreSQL instance (pg_cron is not in PGlite).
create extension if not exists pg_cron;
select cron.schedule('worksays-publish-content','* * * * *','select private.publish_due_content()');
