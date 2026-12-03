import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
const worker = "10000000-0000-4000-8000-000000000001",
  employer = "10000000-0000-4000-8000-000000000002",
  customer = "10000000-0000-4000-8000-000000000003",
  outsider = "10000000-0000-4000-8000-000000000004";
test("database ownership, private messaging, admin and booking security", async (t) => {
  const db = new PGlite();
  try {
    await db.exec(
      `create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,raw_user_meta_data jsonb default '{}');create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);alter table storage.objects enable row level security;grant usage on schema storage to authenticated;grant select,insert,update,delete on storage.objects to authenticated;create function storage.foldername(name text) returns text[] language sql immutable as $$ select string_to_array(name,'/') $$;create publication supabase_realtime;`,
    );
    const core = await fs.readFile(
      new URL("../supabase/migrations/202611300001_core.sql", import.meta.url),
      "utf8",
    );
    await db.exec(
      core.replace(
        "create extension if not exists pgcrypto;",
        "-- gen_random_uuid is built into this test PostgreSQL.",
      ),
    );
    await db.exec(
      await fs.readFile(
        new URL(
          "../supabase/migrations/202611300002_storage_realtime.sql",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    await db.exec(
      await fs.readFile(
        new URL(
          "../supabase/migrations/202611300003_write_limits.sql",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    await db.exec(
      await fs.readFile(
        new URL(
          "../supabase/migrations/202612020007_member_post_media.sql",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    await db.exec(
      await fs.readFile(
        new URL(
          "../supabase/migrations/202612030008_public_explore.sql",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    await db.exec(
      "grant usage on schema auth,storage to anon; grant select on storage.objects to anon;",
    );
    await db.exec(await fs.readFile(new URL("../supabase/migrations/202612030009_shareable_profiles.sql", import.meta.url), "utf8"));
    for (const [id, name] of [
      [worker, "Worker One"],
      [employer, "Employer Two"],
      [customer, "Customer Three"],
      [outsider, "Outsider Four"],
    ])
      await db.query(
        "insert into auth.users(id,raw_user_meta_data) values($1,$2)",
        [id, JSON.stringify({ display_name: name, role: "admin" })],
      );
    async function as(id: string) {
      await db.exec("reset role");
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
        id,
      ]);
      await db.exec("set role authenticated");
    }
    async function rows(sql: string, params: unknown[] = []) {
      return (await db.query(sql, params)).rows as Record<string, unknown>[];
    }
    await t.test("shared profile is opt-in and excludes private information", async () => {
      await db.exec("reset role");
      await db.exec("select set_config('request.jwt.claim.sub','','false'); set role anon");
      assert.equal((await rows("select public.worker_profile($1) as profile", [worker]))[0].profile, null);
      await as(worker);
      await db.exec("update public.profiles set headline='Electrician',experience_years=5,public_profile=true where id='"+worker+"'");
      await db.query("insert into public.posts(author_id,body,visibility) values($1,'Shared work','everyone'),($1,'Private work','connections')", [worker]);
      await db.exec("reset role; select set_config('request.jwt.claim.sub','','false'); set role anon");
      const value = (await rows("select public.worker_profile($1) as profile", [worker]))[0].profile as Record<string,unknown>;
      const sharedPosts = value.posts as {body:string}[];
      assert.deepEqual(sharedPosts.map(p=>p.body),["Shared work"]);
      assert.equal(value.headline,"Electrician"); assert.equal(value.experience_years,5);
      assert.deepEqual(Object.keys(value).sort(), ['id','display_name','headline','city','about','skills','experience_years','avatar_path','available','posts'].sort());
      await assert.rejects(db.exec("select * from public.profiles"));
      await as(customer);
      assert.equal((await rows("update public.profiles set public_profile=false where id=$1 returning id", [worker])).length,0);
      await as(worker);
      await db.query("delete from public.posts where author_id=$1",[worker]);
      await db.exec("update public.profiles set public_profile=false where id='"+worker+"'");
      await db.exec("reset role; select set_config('request.jwt.claim.sub','','false'); set role anon");
      assert.equal((await rows("select public.worker_profile($1) as profile", [worker]))[0].profile,null);
    });
    await t.test("signup metadata cannot grant admin privileges", async () => {
      await as(worker);
      assert.equal(
        (await rows("select public.admin_status() as admin"))[0].admin,
        false,
      );
      await assert.rejects(
        db.exec(`insert into private.admin_users values('${worker}')`),
      );
    });
    await t.test(
      "profile ownership cannot be changed or bypassed",
      async () => {
        await as(worker);
        const result = await rows(
          "update public.profiles set headline=$1 where id=$2 returning id",
          ["tampered", customer],
        );
        assert.equal(result.length, 0);
        await assert.rejects(
          db.query("update public.profiles set id=$1 where id=$2", [
            outsider,
            worker,
          ]),
        );
      },
    );
    await t.test(
      "member media follows post visibility and cannot impersonate another owner",
      async () => {
        await as(worker);
        const path = `${worker}/photo`;
        await db.query(
          "insert into storage.objects(bucket_id,name) values('worksays-posts',$1)",
          [path],
        );
        await db.query(
          "insert into public.posts(author_id,body,visibility,media_path,media_type) values($1,'Photo','connections',$2,'image/png')",
          [worker, path],
        );
        await as(outsider);
        assert.equal(
          (
            await rows(
              "select * from storage.objects where bucket_id='worksays-posts'",
            )
          ).length,
          0,
        );
        await assert.rejects(
          db.query(
            "insert into storage.objects(bucket_id,name) values('worksays-posts',$1)",
            [`${worker}/forged`],
          ),
        );
        await assert.rejects(
          db.query(
            "insert into public.posts(author_id,body,media_path,media_type) values($1,'Forged',$2,'image/png')",
            [outsider, path],
          ),
        );
        await as(worker);
        await db.query(
          "update public.posts set visibility='public' where media_path=$1",
          [path],
        );
        await as(outsider);
        assert.equal(
          (
            await rows(
              "select * from storage.objects where bucket_id='worksays-posts'",
            )
          ).length,
          1,
        );
        await as(worker);
        await db.query("delete from public.posts where media_path=$1", [path]);
        await as(outsider);
        assert.equal(
          (
            await rows(
              "select * from storage.objects where bucket_id='worksays-posts'",
            )
          ).length,
          0,
        );
      },
    );
    await t.test(
      "guests see only explicitly public posts and media, with no private table or write access",
      async () => {
        await as(worker);
        const media = `${worker}/guest-photo`;
        await db.query(
          "insert into storage.objects(bucket_id,name) values('worksays-posts',$1)",
          [media],
        );
        await db.query(
          "insert into public.posts(author_id,body,visibility,media_path,media_type) values($1,'Explore this work','everyone',$2,'image/png')",
          [worker, media],
        );
        await db.query(
          "insert into public.posts(author_id,body,visibility) values($1,'Members only work','public')",
          [worker],
        );
        await db.exec(
          "reset role; select set_config('request.jwt.claim.sub','',false); set role anon;",
        );
        const feed = await rows("select * from public.explore_work()");
        assert.equal(feed.length, 1);
        assert.equal(feed[0].body, "Explore this work");
        assert.equal("city" in feed[0], false);
        assert.equal("avatar_path" in feed[0], false);
        assert.equal(
          (
            await rows(
              "select * from storage.objects where bucket_id='worksays-posts'",
            )
          ).length,
          1,
        );
        await assert.rejects(db.exec("select * from public.profiles"));
        await assert.rejects(db.exec("select * from public.posts"));
        await assert.rejects(
          db.exec(
            "insert into public.posts(author_id,body) values('" +
              worker +
              "','Forged')",
          ),
        );
        await assert.rejects(db.exec("select * from public.messages"));
        await as(worker);
        await db.query(
          "update public.posts set visibility='connections' where media_path=$1",
          [media],
        );
        await db.exec(
          "reset role; select set_config('request.jwt.claim.sub','',false); set role anon;",
        );
        assert.equal(
          (await rows("select * from public.explore_work()")).length,
          0,
        );
        assert.equal(
          (
            await rows(
              "select * from storage.objects where bucket_id='worksays-posts'",
            )
          ).length,
          0,
        );
      },
    );
    let postId = "";
    await t.test(
      "connection-only posts are invisible to strangers",
      async () => {
        await as(worker);
        postId = (
          await rows(
            "insert into public.posts(author_id,body,visibility) values($1,'A private work update','connections') returning id",
            [worker],
          )
        )[0].id as string;
        await as(outsider);
        assert.equal(
          (await rows("select * from public.posts where id=$1", [postId]))
            .length,
          0,
        );
        await assert.rejects(
          db.query(
            "insert into public.comments(post_id,author_id,body) values($1,$2,$3)",
            [postId, outsider, "Unauthorised comment"],
          ),
        );
      },
    );
    await t.test("only the recipient can accept an invitation", async () => {
      await as(worker);
      await db.query(
        "insert into public.connections(requester,recipient) values($1,$2)",
        [worker, customer],
      );
      assert.equal(
        (
          await rows(
            "update public.connections set status='accepted' where requester=$1 returning id",
            [worker],
          )
        ).length,
        0,
      );
      await as(customer);
      assert.equal(
        (
          await rows(
            "update public.connections set status='accepted' where requester=$1 returning id",
            [worker],
          )
        ).length,
        1,
      );
      assert.equal(
        (await rows("select * from public.posts where id=$1", [postId])).length,
        1,
      );
    });
    let conversation = "";
    await t.test(
      "messages and membership are private and cannot be forged",
      async () => {
        await as(worker);
        conversation = (
          await rows("select public.start_conversation($1) as id", [customer])
        )[0].id as string;
        assert.equal(
          (
            await rows("select public.start_conversation($1) as id", [customer])
          )[0].id,
          conversation,
        );
        await db.query(
          "insert into public.messages(conversation_id,sender_id,body) values($1,$2,$3)",
          [conversation, worker, "Private work conversation"],
        );
        await as(outsider);
        assert.equal((await rows("select * from public.messages")).length, 0);
        await assert.rejects(
          db.query(
            "insert into public.messages(conversation_id,sender_id,body) values($1,$2,$3)",
            [conversation, outsider, "Cannot enter"],
          ),
        );
        await assert.rejects(
          db.query(
            "insert into public.conversation_members(conversation_id,user_id) values($1,$2)",
            [conversation, outsider],
          ),
        );
        await as(customer);
        assert.equal((await rows("select * from public.messages")).length, 1);
      },
    );
    let jobId = "",
      applicationId = "";
    await t.test(
      "job publishing and application pipeline enforce roles and ownership",
      async () => {
        await as(employer);
        await db.query(
          "update public.profiles set account_type='employer' where id=$1",
          [employer],
        );
        jobId = (
          await rows(
            "insert into public.jobs(employer_id,title,company_name,city,description,salary_min,salary_max,job_type) values($1,'Electrician','Demo Company','Mumbai','Install and maintain electrical systems safely.',25000,40000,'Full-time') returning id",
            [employer],
          )
        )[0].id as string;
        await as(worker);
        applicationId = (
          await rows(
            "insert into public.applications(job_id,applicant_id) values($1,$2) returning id",
            [jobId, worker],
          )
        )[0].id as string;
        await assert.rejects(
          db.query(
            "update public.applications set status='hired' where id=$1",
            [applicationId],
          ),
        );
        await assert.rejects(
          db.query(
            "insert into public.applications(job_id,applicant_id) values($1,$2)",
            [jobId, worker],
          ),
        );
        await as(outsider);
        assert.equal(
          (await rows("select * from public.applications")).length,
          0,
        );
        await as(employer);
        await db.query(
          "update public.applications set status='shortlisted' where id=$1",
          [applicationId],
        );
        assert.equal(
          (
            await rows("select status from public.applications where id=$1", [
              applicationId,
            ])
          )[0].status,
          "shortlisted",
        );
      },
    );
    let bookingId = "";
    await t.test(
      "booking transitions cannot be skipped or confirmed by the worker",
      async () => {
        await as(worker);
        const serviceId = (
          await rows(
            "insert into public.services(worker_id,title,description,city,price) values($1,'Electrical repair','Safe residential electrical repair','Mumbai',1200) returning id",
            [worker],
          )
        )[0].id;
        await as(customer);
        bookingId = (
          await rows(
            "insert into public.bookings(service_id,customer_id,worker_id,description,scheduled_date) values($1,$2,$3,'Repair the kitchen electrical wiring',current_date+1) returning id",
            [serviceId, customer, worker],
          )
        )[0].id as string;
        await assert.rejects(
          db.query("update public.bookings set status='accepted' where id=$1", [
            bookingId,
          ]),
        );
        await as(worker);
        await db.query(
          "update public.bookings set status='accepted' where id=$1",
          [bookingId],
        );
        await assert.rejects(
          db.query(
            "update public.bookings set status='completed' where id=$1",
            [bookingId],
          ),
        );
        await db.query(
          "update public.bookings set status='in_progress' where id=$1",
          [bookingId],
        );
        await assert.rejects(
          db.query(
            "update public.bookings set status='completed' where id=$1",
            [bookingId],
          ),
        );
        await as(customer);
        await db.query(
          "update public.bookings set status='completed' where id=$1",
          [bookingId],
        );
        await as(outsider);
        assert.equal((await rows("select * from public.bookings")).length, 0);
      },
    );
    await t.test(
      "verification documents are private and approvals cannot be self-issued",
      async () => {
        await as(worker);
        await db.query(
          "insert into storage.objects(bucket_id,name) values('worksays-verification',$1)",
          [worker + "/certificate.pdf"],
        );
        const v = (
          await rows(
            "insert into public.verification_requests(user_id,document_path,kind) values($1,$2,'skill') returning id",
            [worker, worker + "/certificate.pdf"],
          )
        )[0].id;
        assert.equal(
          (
            await rows(
              "update public.verification_requests set status='approved' where id=$1 returning id",
              [v],
            )
          ).length,
          0,
        );
        await assert.rejects(
          db.query(
            "insert into public.verification_requests(user_id,document_path,kind,status) values($1,$2,'skill','approved')",
            [worker, worker + "/forged.pdf"],
          ),
        );
        await as(outsider);
        assert.equal((await rows("select * from storage.objects")).length, 0);
        await assert.rejects(
          db.query(
            "insert into storage.objects(bucket_id,name) values('worksays-verification',$1)",
            [worker + "/intrusion.pdf"],
          ),
        );
        await db.exec("reset role");
        await db.query("insert into private.admin_users values($1)", [
          employer,
        ]);
        await as(employer);
        assert.equal(
          (await rows("select public.admin_status() as admin"))[0].admin,
          true,
        );
        assert.equal((await rows("select * from storage.objects")).length, 1);
        await db.query(
          "update public.verification_requests set status='approved',review_note='Reviewed credential source' where id=$1",
          [v],
        );
        assert.equal((await rows("select * from public.audit_logs")).length, 1);
      },
    );
    await t.test(
      "notifications cannot be written or read by another member",
      async () => {
        await as(outsider);
        assert.equal(
          (await rows("select * from public.notifications")).length,
          0,
        );
        await assert.rejects(
          db.query(
            "insert into public.notifications(user_id,title) values($1,$2)",
            [customer, "Forged notification"],
          ),
        );
      },
    );
    await t.test(
      "all application tables have RLS and all buckets are private",
      async () => {
        await db.exec("reset role");
        const unsecured = await rows(
          "select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and not c.relrowsecurity",
        );
        assert.deepEqual(unsecured, []);
        assert.equal(
          (await rows("select * from storage.buckets where public")).length,
          0,
        );
      },
    );
    await t.test(
      "rate limits cannot be bypassed with an invented timestamp",
      async () => {
        await as(outsider);
        for (let i = 0; i < 10; i++)
          await db.query(
            "insert into public.posts(author_id,body,created_at) values($1,$2,'2000-01-01')",
            [outsider, `Post ${i}`],
          );
        await assert.rejects(
          db.query(
            "insert into public.posts(author_id,body,created_at) values($1,'Spam attempt','2000-01-01')",
            [outsider],
          ),
          /Too many requests/,
        );
      },
    );
  } finally {
    await db.close();
  }
});

