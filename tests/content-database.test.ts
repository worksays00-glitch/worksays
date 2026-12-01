import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
const owner = "20000000-0000-4000-8000-000000000001",
  editor = "20000000-0000-4000-8000-000000000002",
  publisher = "20000000-0000-4000-8000-000000000003",
  member = "20000000-0000-4000-8000-000000000004",
  other = "20000000-0000-4000-8000-000000000005";
test("official content lifecycle and security in PostgreSQL", async (t) => {
  const db = new PGlite();
  try {
    await db.exec(
      `create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,raw_user_meta_data jsonb default '{}');create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;grant usage on schema auth to anon,authenticated;grant execute on function auth.uid() to anon,authenticated;create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);alter table storage.objects enable row level security;grant usage on schema storage to anon,authenticated;grant select,insert,update,delete on storage.objects to authenticated;grant select on storage.objects to anon;create function storage.foldername(name text) returns text[] language sql immutable as $$ select string_to_array(name,'/') $$;create publication supabase_realtime;`,
    );
    for (const file of [
      "202611300001_core.sql",
      "202611300002_storage_realtime.sql",
      "202611300003_write_limits.sql",
      "202611300004_content_studio.sql",
      "202612010006_closed_polls.sql",
    ])
      await db.exec(
        (
          await fs.readFile(
            new URL("../supabase/migrations/" + file, import.meta.url),
            "utf8",
          )
        ).replace("create extension if not exists pgcrypto;", ""),
      );
    for (const [id, name] of [
      [owner, "Owner"],
      [editor, "Editor"],
      [publisher, "Publisher"],
      [member, "Member"],
      [other, "Other"],
    ])
      await db.query(
        "insert into auth.users(id,raw_user_meta_data) values($1,$2)",
        [
          id,
          JSON.stringify({
            display_name: name,
            role: "administrator",
            official: true,
          }),
        ],
      );
    await db.query(
      "insert into private.content_staff values($1,'administrator'),($2,'editor'),($3,'publisher')",
      [owner, editor, publisher],
    );
    async function as(id: string | null) {
      await db.exec("reset role");
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
        id ?? "",
      ]);
      await db.exec(id ? "set role authenticated" : "set role anon");
    }
    async function root() {
      await db.exec("reset role");
      await db.exec("select set_config('request.jwt.claim.sub','',false)");
    }
    async function rows(sql: string, params: unknown[] = []) {
      return (await db.query(sql, params)).rows as Record<string, any>[];
    }
    let pid = "";
    await t.test(
      "normal users cannot claim official identity or content roles",
      async () => {
        await as(member);
        assert.equal(
          (await rows("select public.content_role() role"))[0].role,
          null,
        );
        await assert.rejects(
          db.exec(
            "insert into public.official_posts(title) values('Impersonation')",
          ),
        );
        await assert.rejects(
          db.exec(
            "update public.profiles set username='worksays' where id=auth.uid()",
          ),
        );
        await assert.rejects(
          db.exec(
            "select public.manage_content_staff(auth.uid(),'administrator')",
          ),
        );
        await assert.rejects(db.exec("select * from private.content_staff"));
      },
    );
    await t.test(
      "editors create and edit drafts but cannot publish or feature",
      async () => {
        await as(editor);
        pid = (
          await rows(
            'insert into public.official_posts(title,body,translations) values(\'Welcome\',\'Let your work speak.\', \'{"hi":{"title":"स्वागत","body":"अपना हुनर दिखाएँ"}}\') returning id',
          )
        )[0].id;
        await db.query(
          "update public.official_posts set body='Share your skills.' where id=$1",
          [pid],
        );
        await assert.rejects(
          db.query(
            "update public.official_posts set state='published' where id=$1",
            [pid],
          ),
          /Publisher/,
        );
        await assert.rejects(
          db.query(
            "update public.official_posts set featured=true where id=$1",
            [pid],
          ),
        );
        await as(null);
        assert.equal(
          (await rows("select * from public.official_posts")).length,
          0,
        );
        await assert.rejects(db.exec("select * from public.profiles"));
      },
    );
    await t.test(
      "private media is inaccessible until its post is published",
      async () => {
        await as(editor);
        await db.query(
          "insert into storage.objects(bucket_id,name) values('worksays-official',$1)",
          [editor + "/test.png"],
        );
        await db.query(
          "insert into public.official_media(post_id,path,name,mime,bytes) values($1,$2,'Craft','image/png',300)",
          [pid, editor + "/test.png"],
        );
        await as(null);
        assert.equal(
          (await rows("select * from public.official_media")).length,
          0,
        );
        assert.equal((await rows("select * from storage.objects")).length, 0);
        await as(publisher);
        await db.query(
          "update public.official_posts set state='published' where id=$1",
          [pid],
        );
        await as(null);
        assert.equal(
          (await rows("select * from public.official_posts")).length,
          1,
        );
        assert.equal((await rows("select * from storage.objects")).length, 1);
        await as(editor);
        await assert.rejects(
          db.query(
            "update public.official_media set post_id=null where post_id=$1",
            [pid],
          ),
          /Publisher permission/,
        );
        assert.equal(
          (
            await rows(
              "update public.official_posts set title='unauthorized' where id=$1 returning id",
              [pid],
            )
          ).length,
          0,
        );
      },
    );
    await t.test(
      "followers control their own subscriptions and receive publication notifications",
      async () => {
        await as(member);
        await db.query(
          "insert into public.official_follows(user_id) values($1)",
          [member],
        );
        await as(other);
        assert.equal(
          (await rows("select * from public.official_follows")).length,
          0,
        );
        await as(publisher);
        await db.exec(
          "insert into public.official_posts(title,body,state) values('New lesson','Learn with the community.','published')",
        );
        await as(member);
        assert.equal(
          (
            await rows(
              "select * from public.notifications where title='WorkSays published a new update'",
            )
          ).length,
          1,
        );
        await db.exec(
          "update public.official_follows set muted=true where user_id=auth.uid()",
        );
        await as(publisher);
        await db.exec(
          "insert into public.official_posts(title,body,state) values('Another lesson','Work safely.','published')",
        );
        await as(member);
        assert.equal(
          (
            await rows(
              "select * from public.notifications where title='WorkSays published a new update'",
            )
          ).length,
          1,
        );
      },
    );
    await t.test("scheduling publishes due posts exactly once", async () => {
      await as(publisher);
      const scheduled = (
        await rows(
          "insert into public.official_posts(title,body,state,publish_at) values('Scheduled story','Real work.','scheduled',now()+interval '1 hour') returning id",
        )
      )[0].id;
      await as(null);
      assert.equal(
        (
          await rows("select * from public.official_posts where id=$1", [
            scheduled,
          ])
        ).length,
        0,
      );
      await root();
      assert.equal(
        (await rows("select private.publish_due_content() n"))[0].n,
        0,
      );
      await db.query(
        "update public.official_posts set publish_at=now()-interval '1 minute' where id=$1",
        [scheduled],
      );
      assert.equal(
        (await rows("select private.publish_due_content() n"))[0].n,
        1,
      );
      assert.equal(
        (await rows("select private.publish_due_content() n"))[0].n,
        0,
      );
      await as(member);
      await assert.rejects(db.exec("select private.publish_due_content()"));
    });
    await t.test(
      "engagement, polls, reports and moderation enforce ownership",
      async () => {
        await as(member);
        await db.query(
          "insert into public.official_engagements(post_id,user_id,kind) values($1,$2,'like'),($1,$2,'save'),($1,$2,'repost')",
          [pid, member],
        );
        await assert.rejects(
          db.query(
            "insert into public.official_engagements(post_id,user_id,kind) values($1,$2,'like')",
            [pid, other],
          ),
        );
        const comment = (
          await rows(
            "insert into public.official_comments(post_id,user_id,display_name,body,hidden) values($1,$2,'Forged name','Useful work.',true) returning *",
            [pid, member],
          )
        )[0];
        assert.equal(comment.display_name, "Member");
        assert.equal(comment.hidden, false);
        await as(publisher);
        await db.query(
          "update public.official_comments set hidden=true where id=$1",
          [comment.id],
        );
        const poll = (
          await rows(
            "insert into public.official_posts(kind,title,body,poll_options,poll_ends_at,state) values('poll','Next skill?','Vote now',array['Welding','Woodwork'],now()+interval '2 days','published') returning id",
          )
        )[0].id;
        await as(member);
        await assert.rejects(
          db.query("insert into public.official_votes values($1,$2,9,now())", [
            poll,
            member,
          ]),
        );
        await db.query(
          "insert into public.official_votes(post_id,user_id,choice) values($1,$2,0)",
          [poll, member],
        );
        await db.query(
          "update public.official_votes set choice=1 where post_id=$1",
          [poll],
        );
        await as(publisher);
        await assert.rejects(
          db.query(
            "update public.official_posts set poll_options=array['Changed','Different'] where id=$1",
            [poll],
          ),
          /cannot change/,
        );
        await root();
        await db.exec(
          "alter table public.official_posts disable trigger guard_official_post",
        );
        await db.query(
          "update public.official_posts set poll_ends_at=now()-interval '1 hour' where id=$1",
          [poll],
        );
        await db.exec(
          "alter table public.official_posts enable trigger guard_official_post",
        );
        await as(publisher);
        await db.query(
          "update public.official_posts set pinned=true where id=$1",
          [poll],
        );
        await as(member);
        await assert.rejects(
          db.query(
            "update public.official_votes set choice=0 where post_id=$1",
            [poll],
          ),
        );
        await as(null);
        assert.equal(
          (
            await rows("select * from public.official_comments where id=$1", [
              comment.id,
            ])
          ).length,
          0,
        );
        const stats = (
          await rows("select public.official_stats($1) data", [pid])
        )[0].data;
        assert.equal(stats.likes, 1);
        assert.equal(stats.saves, 1);
        assert.equal(stats.reposts, 1);
        await assert.rejects(
          db.exec("select * from public.official_engagements"),
        );
      },
    );
    await t.test(
      "official inbox is private and replies notify members",
      async () => {
        await as(member);
        await db.query(
          "insert into public.official_messages(user_id,body) values($1,'Hello official team')",
          [member],
        );
        await assert.rejects(
          db.query(
            "insert into public.official_messages(user_id,body,from_staff) values($1,'Forged official reply',true)",
            [member],
          ),
        );
        await as(other);
        assert.equal(
          (await rows("select * from public.official_messages")).length,
          0,
        );
        await as(editor);
        await db.query(
          "insert into public.official_messages(user_id,body,from_staff) values($1,'Welcome to WorkSays',true)",
          [member],
        );
        await as(member);
        assert.equal(
          (await rows("select * from public.official_messages")).length,
          2,
        );
        assert.equal(
          (
            await rows(
              "select * from public.notifications where title='WorkSays replied'",
            )
          ).length,
          1,
        );
      },
    );
    await t.test(
      "analytics use measured events, deduplicate, attribute once and are staff-only",
      async () => {
        await as(null);
        const visitor = "30000000-0000-4000-8000-000000000001";
        for (let i = 0; i < 2; i++)
          await db.query(
            "select public.record_content_event($1,$2,'impression')",
            [pid, visitor],
          );
        await db.query(
          "select public.record_content_event($1,$2,'watch','hi',999)",
          [pid, visitor],
        );
        await assert.rejects(
          db.exec("select public.content_analytics(current_date,current_date)"),
        );
        await as(member);
        await db.query("select public.attribute_content_registration($1)", [
          pid,
        ]);
        await db.query("select public.attribute_content_registration($1)", [
          pid,
        ]);
        await as(editor);
        const stats = (
          await rows(
            "select public.content_analytics(current_date,current_date) data",
          )
        )[0].data;
        assert.equal(stats.events.impression, 1);
        assert.equal(stats.watch_seconds, 30);
        assert.equal(stats.registrations, 1);
        assert.equal(stats.reach, 1);
      },
    );
    await t.test(
      "content administrators can assign limited staff without platform admin access",
      async () => {
        await as(owner);
        await db.query("select public.manage_content_staff($1,'editor')", [
          other,
        ]);
        assert.ok(
          (await rows("select * from public.content_audit_log()")).length > 0,
        );
        await as(other);
        assert.equal(
          (await rows("select public.content_role() role"))[0].role,
          "editor",
        );
        assert.equal(
          (await rows("select public.admin_status() admin"))[0].admin,
          false,
        );
        await assert.rejects(
          db.query("select public.manage_content_staff($1,'administrator')", [
            other,
          ]),
        );
      },
    );
    await t.test(
      "archiving removes public access and private media links",
      async () => {
        await as(publisher);
        await db.query(
          "update public.official_posts set state='archived' where id=$1",
          [pid],
        );
        await as(null);
        assert.equal(
          (await rows("select * from public.official_posts where id=$1", [pid]))
            .length,
          0,
        );
        assert.equal(
          (
            await rows("select * from public.official_media where post_id=$1", [
              pid,
            ])
          ).length,
          0,
        );
        assert.equal((await rows("select * from storage.objects")).length, 0);
        await root();
        assert.equal(
          (
            await rows(
              "select count(*) n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and relkind='r' and not relrowsecurity",
            )
          )[0].n,
          0,
        );
      },
    );
  } finally {
    await db.close();
  }
});
