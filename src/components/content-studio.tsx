"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  FileText,
  ImageIcon,
  BarChart3,
  Users,
  MessageSquare,
  ShieldCheck,
  Plus,
} from "lucide-react";
import { supabase, configured } from "@/lib/supabase";
import {
  blankPost,
  contentKinds,
  csvCell,
  postSchema,
  splitTags,
  validateMedia,
  type OfficialPost,
  type OfficialMedia,
  type OfficialRole,
} from "@/lib/official";
import { languages } from "@/lib/i18n";
import { useWorkSays } from "./platform-provider";
import { Action, Empty, Field, Form, text } from "./ui";
import {
  checked,
  contentRpc,
  MediaAsset,
  OfficialBadge,
  OfficialPostCard,
} from "./official-community";
const sections = [
  "Overview",
  "Create post",
  "Drafts",
  "Scheduled",
  "Published",
  "Archived",
  "Media library",
  "Calendar",
  "Featured & pinned",
  "Comments & reports",
  "Inbox",
  "Analytics",
  "Team & audit",
  "Brand profile",
] as const;
const date = (value: string | null) =>
  value ? new Date(value).toLocaleString() : "—";
export function ContentStudio() {
  const p = useWorkSays();
  const [role, setRole] = useState<OfficialRole>(null),
    [ready, setReady] = useState(false),
    [error, setError] = useState(""),
    [section, setSection] = useState<string>("Overview"),
    [posts, setPosts] = useState<OfficialPost[]>([]),
    [editing, setEditing] = useState<OfficialPost | null>(null);
  const reload = useCallback(async () => {
    if (!configured) {
      setReady(true);
      return;
    }
    try {
      const role = await contentRpc<OfficialRole>("content_role");
      setRole(role);
      if (role)
        setPosts(
          (await checked(
            supabase()
              .from("official_posts")
              .select("*")
              .order("created_at", { ascending: false })
              .limit(300),
          )) as OfficialPost[],
        );
      setError("");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not load Content Studio.",
      );
    } finally {
      setReady(true);
    }
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);
  if (!ready)
    return <p aria-busy="true">Checking Content Studio permissions…</p>;
  if (!role)
    return (
      <section className="card padded narrow">
        <OfficialBadge />
        <h1>Content Studio</h1>
        <Empty title="Content staff access required">
          The owner assigns editor, publisher or content administrator access.
          Personal profile settings cannot grant these permissions.
        </Empty>
        {error && <p role="alert">{error}</p>}
        <Link href="/worksays" className="button outline">
          View official community
        </Link>
      </section>
    );
  const canPublish = role !== "editor";
  const showEditor = (post: OfficialPost | null = null) => {
    setEditing(post);
    setSection("Create post");
  };
  async function state(post: OfficialPost, changes: Record<string, unknown>) {
    const data = await checked(
      supabase()
        .from("official_posts")
        .update(changes)
        .eq("id", post.id)
        .eq("revision", post.revision)
        .select("id"),
    );
    if (!data?.length)
      throw new Error(
        "Post changed or access denied. Refresh before trying again.",
      );
    await reload();
  }
  const selected = posts.filter((post) =>
    section === "Drafts"
      ? post.state === "draft"
      : section === "Scheduled"
        ? post.state === "scheduled"
        : section === "Published"
          ? post.state === "published"
          : section === "Archived"
            ? ["archived", "deleted"].includes(post.state)
            : section === "Featured & pinned"
              ? post.featured || post.pinned
              : post.state !== "deleted",
  );
  return (
    <div className="studio">
      <header className="studio-heading">
        <div>
          <div className="eyebrow">OFFICIAL WORKSAYS COMMUNITY</div>
          <h1>Content Studio</h1>
          <p>Make good work impossible to overlook.</p>
        </div>
        <span className="pill green">{role}</span>
        <Link href="/worksays" className="button outline">
          View public page
        </Link>
      </header>
      <div className="studio-layout">
        <nav className="studio-nav" aria-label="Content Studio sections">
          {sections
            .filter(
              (s) =>
                role === "administrator" ||
                !["Team & audit", "Brand profile"].includes(s),
            )
            .map((s, i) => (
              <button
                key={s}
                className={section === s ? "active" : ""}
                onClick={() => {
                  setSection(s);
                  if (s === "Create post") setEditing(null);
                }}
              >
                {i === 1 ? (
                  <Plus size={17} />
                ) : i === 10 ? (
                  <MessageSquare size={17} />
                ) : i === 11 ? (
                  <BarChart3 size={17} />
                ) : i === 12 ? (
                  <Users size={17} />
                ) : i === 6 ? (
                  <ImageIcon size={17} />
                ) : i === 7 ? (
                  <CalendarDays size={17} />
                ) : (
                  <FileText size={17} />
                )}{" "}
                {s}
              </button>
            ))}
        </nav>
        <main className="studio-content">
          {error && (
            <p className="notice" role="alert">
              {error}
            </p>
          )}
          {section === "Create post" ? (
            <PostEditor
              key={editing?.id ?? "new"}
              original={editing}
              canPublish={canPublish}
              onSave={async (post) => {
                setEditing(post);
                await reload();
              }}
            />
          ) : section === "Media library" ? (
            <MediaLibrary />
          ) : section === "Analytics" ? (
            <ContentAnalytics />
          ) : section === "Team & audit" ? (
            <TeamPanel />
          ) : section === "Comments & reports" ? (
            <Moderation canPublish={canPublish} />
          ) : section === "Inbox" ? (
            <StudioInbox />
          ) : section === "Brand profile" ? (
            <BrandEditor />
          ) : (
            <>
              <div className="studio-section-title">
                <h2>{section}</h2>
                <Action className="outline" onClick={reload}>
                  Refresh
                </Action>
                <button className="primary" onClick={() => showEditor()}>
                  Create post
                </button>
              </div>
              {section === "Overview" && (
                <>
                  <div className="studio-metrics">
                    {["draft", "scheduled", "published"].map((s) => (
                      <div className="card padded" key={s}>
                        <strong>
                          {posts.filter((p) => p.state === s).length}
                        </strong>
                        <span>{s}</span>
                      </div>
                    ))}
                  </div>
                  <section className="card padded">
                    <h2>A week of useful work</h2>
                    <div className="content-week">
                      {[
                        "Monday · Motivation",
                        "Tuesday · Skill of the Day",
                        "Wednesday · Amazing Work",
                        "Thursday · Technical Tips",
                        "Friday · Opportunities",
                        "Saturday · Worker Story",
                        "Sunday · Community Poll",
                      ].map((day) => (
                        <span key={day}>{day}</span>
                      ))}
                    </div>
                    <p>
                      Editorial mix: 40% work & skill videos · 20% education ·
                      15% stories · 15% jobs · 10% WorkSays promotion.
                    </p>
                    <p>
                      Publish original or licensed media. Get workers’
                      permission before sharing their stories.
                    </p>
                  </section>
                </>
              )}
              {section === "Calendar" ? (
                <div className="content-calendar">
                  {selected
                    .filter((p) => p.publish_at || p.published_at)
                    .sort((a, b) =>
                      (a.publish_at ?? a.published_at ?? "").localeCompare(
                        b.publish_at ?? b.published_at ?? "",
                      ),
                    )
                    .map((post) => (
                      <button
                        className="card padded"
                        key={post.id}
                        onClick={() => showEditor(post)}
                      >
                        <CalendarDays />
                        <span>
                          {date(post.publish_at ?? post.published_at)}
                          <strong>
                            {post.title || post.body.slice(0, 60)}
                          </strong>
                          <small>{post.state} · local time</small>
                        </span>
                      </button>
                    ))}
                </div>
              ) : (
                selected.map((post) => (
                  <article
                    className="card padded studio-post-row"
                    key={post.id}
                  >
                    <div>
                      <span className="pill">{post.state}</span>{" "}
                      <small>
                        {post.kind} · {post.language} · revision {post.revision}
                      </small>
                      <h3>
                        {post.title ||
                          post.body.slice(0, 90) ||
                          "Untitled draft"}
                      </h3>
                      <p>{post.body.slice(0, 170)}</p>
                      <small>
                        {date(
                          post.publish_at ??
                            post.published_at ??
                            post.created_at,
                        )}
                      </small>
                    </div>
                    <div className="button-row">
                      <button
                        className="outline"
                        onClick={() => showEditor(post)}
                      >
                        {post.state === "draft" || canPublish ? "Edit" : "View"}
                      </button>
                      {post.state === "published" && (
                        <Link
                          href={`/worksays/posts/${post.id}`}
                          className="button outline"
                        >
                          Open
                        </Link>
                      )}
                      {canPublish && (
                        <>
                          <Action
                            className="outline"
                            onClick={() =>
                              state(post, {
                                state:
                                  post.state === "archived" ||
                                  post.state === "deleted"
                                    ? "draft"
                                    : "archived",
                              })
                            }
                          >
                            {post.state === "archived" ||
                            post.state === "deleted"
                              ? "Restore draft"
                              : "Archive"}
                          </Action>
                          {post.state !== "deleted" && (
                            <Action
                              className="outline"
                              onClick={() =>
                                state(post, {
                                  state: "deleted",
                                  featured: false,
                                  pinned: false,
                                })
                              }
                            >
                              Move to trash
                            </Action>
                          )}
                          {post.state === "published" && (
                            <>
                              <Action
                                className="outline"
                                onClick={() =>
                                  state(post, { featured: !post.featured })
                                }
                              >
                                {post.featured ? "Unfeature" : "Feature"}
                              </Action>
                              <Action
                                className="outline"
                                onClick={() =>
                                  state(post, { pinned: !post.pinned })
                                }
                              >
                                {post.pinned ? "Unpin" : "Pin"}
                              </Action>
                            </>
                          )}
                        </>
                      )}
                    </div>
                  </article>
                ))
              )}
              {!selected.length && (
                <div className="card">
                  <Empty title="A clean page, ready for a story">
                    Create a draft, add your media and publish when it is ready.
                  </Empty>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
function PostEditor({
  original,
  canPublish,
  onSave,
}: {
  original: OfficialPost | null;
  canPublish: boolean;
  onSave: (post: OfficialPost) => Promise<void>;
}) {
  const [post, setPost] = useState(original ?? blankPost()),
    [language, setLanguage] = useState(""),
    [preview, setPreview] = useState(false),
    [schedule, setSchedule] = useState("");
  const editable = canPublish || post.state === "draft";
  function set<K extends keyof OfficialPost>(key: K, value: OfficialPost[K]) {
    setPost((p) => ({ ...p, [key]: value }));
  }
  async function save(
    state: OfficialPost['state'] = post.state,
  ) {
    const fields = postSchema.parse(post);
    let data: OfficialPost;
    if (!post.id) {
      data = (await checked(
        supabase()
          .from("official_posts")
          .insert({ ...fields, state: "draft" })
          .select()
          .single(),
      )) as OfficialPost;
    } else {
      const publish_at =
        state === "scheduled"
          ? schedule
            ? new Date(schedule).toISOString()
            : post.publish_at
          : post.publish_at;
      if (
        state === "scheduled" &&
        (!publish_at || Date.parse(publish_at) <= Date.now())
      )
        throw new Error("Choose a future date and time.");
      const result = await checked(
        supabase()
          .from("official_posts")
          .update({ ...fields, state, publish_at })
          .eq("id", post.id)
          .eq("revision", post.revision)
          .select(),
      );
      if (!result?.length)
        throw new Error(
          "Someone edited this post. Reload the latest revision before saving.",
        );
      data = result[0] as OfficialPost;
    }
    setPost(data);
    await onSave(data);
  }
  const copy = language
    ? (post.translations[language] ?? { title: "", body: "" })
    : { title: post.title, body: post.body };
  function copyChange(key: "title" | "body", value: string) {
    if (language)
      set("translations", {
        ...post.translations,
        [language]: { ...copy, [key]: value },
      });
    else set(key, value);
  }
  return (
    <section className="stack">
      <div className="studio-section-title">
        <h2>{post.id ? "Edit content" : "Create something worth sharing"}</h2>
        <span className="pill">{post.state}</span>
        <button className="outline" onClick={() => setPreview(!preview)}>
          {preview ? "Back to editor" : "Preview post"}
        </button>
      </div>
      {preview ? (
        <OfficialPostCard post={post} />
      ) : (
        <div className="card padded stack">
          <fieldset disabled={!editable} className="studio-fields">
            <div className="form-grid">
              <Field label="Content format" name="kind">
                <select
                  value={post.kind}
                  onChange={(e) =>
                    set("kind", e.target.value as OfficialPost["kind"])
                  }
                >
                  {contentKinds.map((k) => (
                    <option key={k} value={k}>
                      {k.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Original language" name="language">
                <select
                  value={post.language}
                  onChange={(e) => set("language", e.target.value)}
                >
                  {languages.map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Editing language version" name="version">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                <option value="">Original</option>
                {languages
                  .filter(([id]) => id !== post.language)
                  .map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                      {post.translations[id] ? " · saved translation" : ""}
                    </option>
                  ))}
              </select>
            </Field>
            <p className="muted">
              Add reviewed translations here. Readers see their preferred
              version when one exists; no machine-generated translation is
              claimed.
            </p>
            <Field label="Title" name="title">
              <input
                value={copy.title}
                onChange={(e) => copyChange("title", e.target.value)}
                maxLength={180}
              />
            </Field>
            <Field label="Caption or article body" name="body">
              <textarea
                className="article-editor"
                value={copy.body}
                onChange={(e) => copyChange("body", e.target.value)}
                maxLength={30000}
                dir="auto"
              />
            </Field>
            {language && post.translations[language] && (
              <button
                className="text-button"
                onClick={() => {
                  const next = { ...post.translations };
                  delete next[language];
                  set("translations", next);
                }}
              >
                Remove this translation
              </button>
            )}
            <div className="form-grid">
              <Field label="Hashtags (comma separated)" name="tags">
                <input
                  defaultValue={post.tags.join(", ")}
                  onBlur={(e) => set("tags", splitTags(e.target.value))}
                />
              </Field>
              <Field label="Skill tags (comma separated)" name="skills">
                <input
                  defaultValue={post.skills.join(", ")}
                  onBlur={(e) => set("skills", splitTags(e.target.value))}
                />
              </Field>
              <Field label="Location relevance" name="city">
                <input
                  value={post.city}
                  onChange={(e) => set("city", e.target.value)}
                  maxLength={80}
                />
              </Field>
              <Field label="Campaign name" name="campaign">
                <input
                  value={post.campaign}
                  onChange={(e) => set("campaign", e.target.value)}
                  maxLength={80}
                />
              </Field>
              <Field label="Related HTTPS link" name="link">
                <input
                  type="url"
                  value={post.link_url}
                  onChange={(e) => set("link_url", e.target.value)}
                />
              </Field>
              <Field label="Call to action" name="cta">
                <select
                  value={post.cta}
                  onChange={(e) =>
                    set("cta", e.target.value as OfficialPost["cta"])
                  }
                >
                  <option value="worker">
                    Workers · Create your free profile
                  </option>
                  <option value="employer">
                    Employers · Find skilled talent
                  </option>
                  <option value="customer">
                    Customers · Find a professional
                  </option>
                  <option value="none">No join button</option>
                </select>
              </Field>
            </div>
            <MentionPicker
              ids={post.mentions}
              onChange={(ids) => set("mentions", ids)}
            />
            <label className="checkbox-line">
              <input
                type="checkbox"
                checked={post.public_access}
                onChange={(e) => set("public_access", e.target.checked)}
              />{" "}
              Public access without login
            </label>
            {post.kind === "newsletter" && (
              <p className="notice">
                Newsletter web edition. Followers who opt in receive an in-app
                notification. Email distribution is not enabled.
              </p>
            )}
            {post.kind === "poll" && (
              <>
                <Field label="Poll options (one per line, 2–8)" name="options">
                  <textarea
                    defaultValue={post.poll_options.join("\n")}
                    onBlur={(e) =>
                      set(
                        "poll_options",
                        e.target.value
                          .split("\n")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      )
                    }
                  />
                </Field>
                <Field label="Voting closes (your local time)" name="pollEnd">
                  <input
                    type="datetime-local"
                    defaultValue={
                      post.poll_ends_at ? localDate(post.poll_ends_at) : ""
                    }
                    onChange={(e) =>
                      set(
                        "poll_ends_at",
                        e.target.value
                          ? new Date(e.target.value).toISOString()
                          : null,
                      )
                    }
                  />
                </Field>
              </>
            )}
          </fieldset>
          <div className="button-row">
            <Action
              className="primary"
              disabled={!editable}
              onClick={() => save()}
            >
              {post.id ? "Save changes" : "Save draft to add media"}
            </Action>
            {post.id && canPublish && (
              <>
                <Action className="outline" onClick={() => save("published")}>
                  Publish now
                </Action>
                <label className="field">
                  <span>Schedule (your local time)</span>
                  <input
                    type="datetime-local"
                    value={schedule}
                    onChange={(e) => setSchedule(e.target.value)}
                  />
                </label>
                <Action
                  className="outline"
                  disabled={!schedule}
                  onClick={() => save("scheduled")}
                >
                  Schedule post
                </Action>
                {post.state !== "draft" && (
                  <Action className="outline" onClick={() => save("draft")}>
                    Return to draft
                  </Action>
                )}
              </>
            )}
          </div>
          <small>
            Save before switching sections. Publishing makes public content
            visible to visitors and notifies eligible followers. Scheduling runs
            every minute.
          </small>
        </div>
      )}
      {post.id && <MediaLibrary postId={post.id} editable={editable} />}
    </section>
  );
}
function localDate(value: string) {
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
function MentionPicker({
  ids,
  onChange,
}: {
  ids: string[];
  onChange: (ids: string[]) => void;
}) {
  const { data } = useWorkSays();
  return (
    <Field label="Mention community members" name="mentions">
      <select
        multiple
        value={ids}
        onChange={(e) =>
          onChange(Array.from(e.target.selectedOptions, (o) => o.value))
        }
      >
        {data.profiles.map((p) => (
          <option key={p.id} value={p.id}>
            {p.display_name}
          </option>
        ))}
      </select>
    </Field>
  );
}
function MediaLibrary({
  postId,
  editable = true,
}: {
  postId?: string;
  editable?: boolean;
}) {
  const p = useWorkSays();
  const [media, setMedia] = useState<OfficialMedia[]>([]),
    [all, setAll] = useState<OfficialMedia[]>([]),
    [error, setError] = useState("");
  const reload = useCallback(async () => {
    try {
      const rows = (await checked(
        supabase()
          .from("official_media")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(200),
      )) as OfficialMedia[];
      setAll(rows);
      setMedia(postId ? rows.filter((m) => m.post_id === postId) : rows);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load media.");
    }
  }, [postId]);
  useEffect(() => {
    void reload();
  }, [reload]);
  return (
    <section className="card padded stack">
      <h2>{postId ? "Post media" : "Media library"}</h2>
      <p>
        JPEG, PNG, WebP, MP4, WebM up to 50 MB per file. WebVTT subtitles up to
        1 MB. Vertical, short and long videos play in their original format;
        compress larger videos before uploading.
      </p>
      {error && <p role="alert">{error}</p>}
      {editable && (
        <Form
          submit="Upload media"
          onSubmit={async (f) => {
            const files = f
              .getAll("files")
              .filter((v) => v instanceof File && v.size) as File[];
            if (!files.length) throw new Error("Choose at least one file.");
            if (files.length > 10)
              throw new Error("Upload up to 10 files at a time.");
            if (!f.get("rights"))
              throw new Error(
                "Confirm you have permission to publish this media.",
              );
            for (const file of files) {
              const mime = file.name.toLowerCase().endsWith(".vtt")
                ? "text/vtt"
                : file.type;
              validateMedia(new Uint8Array(await file.arrayBuffer()), mime);
              if (mime.startsWith("image") && !text(f, "alt"))
                throw new Error("Add a description for image accessibility.");
              const ext = (
                {
                  "image/jpeg": "jpg",
                  "image/png": "png",
                  "image/webp": "webp",
                  "video/mp4": "mp4",
                  "video/webm": "webm",
                  "text/vtt": "vtt",
                } as Record<string, string>
              )[mime];
              const path = `${p.userId}/${crypto.randomUUID()}.${ext}`;
              await checked(
                supabase()
                  .storage.from("worksays-official")
                  .upload(path, file, { contentType: mime, upsert: false }),
              );
              await checked(
                supabase()
                  .from("official_media")
                  .insert({
                    post_id: postId ?? null,
                    path,
                    name: file.name.slice(0, 180),
                    mime,
                    bytes: file.size,
                    alt: text(f, "alt"),
                    purpose:
                      mime === "text/vtt" ? "subtitles" : text(f, "purpose"),
                    language: text(f, "language"),
                    position: media.length,
                  }),
              );
            }
            await reload();
          }}
        >
          <Field label="Choose files" name="files">
            <input
              name="files"
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,.vtt"
              required
            />
          </Field>
          <div className="form-grid">
            <Field label="Purpose" name="purpose">
              <select name="purpose">
                <option value="attachment">Post image / video</option>
                <option value="thumbnail">Video thumbnail</option>
                <option value="subtitles">Video subtitles</option>
              </select>
            </Field>
            <Field label="Media language" name="language">
              <select name="language">
                {languages.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field
            label="Image description / accessibility text"
            name="alt"
            max={400}
          />
          <label className="checkbox-line">
            <input type="checkbox" name="rights" required /> I own this media or
            have permission to publish it and feature the people shown.
          </label>
        </Form>
      )}
      {postId && editable && all.some((m) => !m.post_id) && (
        <Form
          submit="Attach from library"
          onSubmit={async (f) => {
            await checked(
              supabase()
                .from("official_media")
                .update({ post_id: postId })
                .eq("id", text(f, "media"))
                .is("post_id", null),
            );
            await reload();
          }}
        >
          <Field label="Unattached media" name="media">
            <select name="media">
              {all
                .filter((m) => !m.post_id)
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
            </select>
          </Field>
        </Form>
      )}
      <div className="studio-media-library">
        {media.map((m) => (
          <article key={m.id} className="card padded">
            <MediaAsset media={m} />
            <strong>{m.name}</strong>
            <small>
              {m.mime} · {(m.bytes / 1024 / 1024).toFixed(2)} MB · {m.purpose}
            </small>
            {editable && (
              <Form
                submit="Save media details"
                onSubmit={async (f) => {
                  await checked(
                    supabase()
                      .from("official_media")
                      .update({
                        alt: text(f, "alt"),
                        position: Number(text(f, "position")),
                      })
                      .eq("id", m.id),
                  );
                  await reload();
                }}
              >
                <Field
                  label="Alt text"
                  name="alt"
                  defaultValue={m.alt}
                  max={400}
                />
                <Field
                  label="Display order"
                  name="position"
                  type="number"
                  min={0}
                  defaultValue={m.position}
                />
              </Form>
            )}
            {postId && editable && (
              <Action
                className="outline"
                onClick={async () => {
                  await checked(
                    supabase()
                      .from("official_media")
                      .update({ post_id: null })
                      .eq("id", m.id),
                  );
                  await reload();
                }}
              >
                Detach from post
              </Action>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
type Analytics = {
  followers: number;
  new_followers: number;
  events: Record<string, number>;
  reach: number;
  watch_seconds: number;
  registrations: number;
  engagements: Record<string, number>;
  comments: number;
  languages: Record<string, number>;
  skills: Record<string, number>;
  daily_followers: { day: string; followers: number }[];
  top_posts: { id: string; title: string; impressions: number }[];
};
function ContentAnalytics() {
  const [data, setData] = useState<Analytics | null>(null),
    [range, setRange] = useState({
      since: new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10),
      until: new Date().toISOString().slice(0, 10),
    }),
    [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      setData(
        await contentRpc<Analytics>("content_analytics", {
          since_date: range.since,
          until_date: range.until,
        }),
      );
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load analytics.");
    }
  }, [range]);
  useEffect(() => {
    void load();
  }, [load]);
  const values = data
    ? {
        "Total followers": data.followers,
        "New current followers": data.new_followers,
        Impressions: data.events.impression ?? 0,
        "Unique session reach": data.reach,
        "Profile visits": data.events.profile_visit ?? 0,
        "Video views (3+ seconds)": data.events.video_view ?? 0,
        "Video watch seconds": data.watch_seconds,
        Likes: data.engagements.like ?? 0,
        Comments: data.comments,
        "Shares initiated": data.events.share ?? 0,
        "Saved posts": data.engagements.save ?? 0,
        Reposts: data.engagements.repost ?? 0,
        "External link clicks": data.events.link ?? 0,
        "Join clicks": data.events.join ?? 0,
        "Attributed registrations": data.registrations,
        "Registration conversion %": data.events.join
          ? +((data.registrations / data.events.join) * 100).toFixed(2)
          : 0,
        "Engagement per impression %": data.events.impression
          ? +(
              ((Object.values(data.engagements).reduce((a, b) => a + b, 0) +
                data.comments +
                (data.events.share ?? 0)) /
                data.events.impression) *
              100
            ).toFixed(2)
          : 0,
      }
    : {};
  return (
    <section className="stack">
      <h2>Content analytics</h2>
      <div className="card padded">
        <div className="form-grid">
          <Field label="From (UTC)" name="since">
            <input
              type="date"
              value={range.since}
              onChange={(e) => setRange({ ...range, since: e.target.value })}
            />
          </Field>
          <Field label="Through (UTC)" name="until">
            <input
              type="date"
              value={range.until}
              onChange={(e) => setRange({ ...range, until: e.target.value })}
            />
          </Field>
        </div>
        <p>
          Actual database interactions and opt-in browser events. Anonymous
          reach means sessions, not identified people. Views require consent;
          blocked or declined tracking is not counted. Counts are not
          independently audited. Shares record an initiated share, not a
          confirmed external publication. Raw events retain 90 days.
        </p>
        <Action
          className="outline"
          disabled={!data}
          onClick={() => {
            const lines = [
              ["Metric", "Value"],
              ...Object.entries(values),
              ...Object.entries(data?.languages ?? {}).map(([k, v]) => [
                "Audience language: " + k,
                v,
              ]),
              ...Object.entries(data?.skills ?? {}).map(([k, v]) => [
                "Follower skill: " + k,
                v,
              ]),
              ...(data?.top_posts ?? []).map((p) => [
                "Post " + p.id + ": " + p.title,
                p.impressions,
              ]),
            ];
            const blob = new Blob(
              [lines.map((r) => r.map(csvCell).join(",")).join("\r\n")],
              { type: "text/csv;charset=utf-8" },
            );
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `worksays-content-${range.since}-${range.until}.csv`;
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          Export CSV
        </Action>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="studio-metrics">
        {Object.entries(values).map(([key, value]) => (
          <div className="card padded" key={key}>
            <strong>{value}</strong>
            <span>{key}</span>
          </div>
        ))}
      </div>
      {data && (
        <>
          <section className="card padded">
            <h3>Top content by impressions</h3>
            {data.top_posts.map((p) => (
              <p key={p.id}>
                <Link href={`/worksays/posts/${p.id}`}>{p.title || p.id}</Link>{" "}
                · {p.impressions}
              </p>
            ))}
            {!data.top_posts.length && (
              <p>No measured impressions in this range.</p>
            )}
          </section>
          <section className="card padded">
            <h3>Follower growth</h3>
            <p>
              Daily additions among current followers; unfollowed accounts are
              excluded.
            </p>
            {data.daily_followers.map((d) => (
              <p key={d.day}>
                {d.day} · {d.followers}
              </p>
            ))}
          </section>
          {[
            ["Audience languages", data.languages],
            ["Current follower skills", data.skills],
          ].map(([name, counts]) => (
            <section className="card padded" key={String(name)}>
              <h3>{String(name)}</h3>
              {Object.entries(counts).map(([key, value]) => (
                <p key={key}>
                  {key} · {value}
                </p>
              ))}
            </section>
          ))}
        </>
      )}
    </section>
  );
}
function TeamPanel() {
  const [team, setTeam] = useState<
      { user_id: string; display_name: string; role: string }[]
    >([]),
    [audit, setAudit] = useState<
      { id: number; action: string; record_id: string; created_at: string }[]
    >([]),
    [error, setError] = useState("");
  const reload = useCallback(async () => {
    try {
      setTeam(await contentRpc("content_team"));
      setAudit(await contentRpc("content_audit_log"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load staff.");
    }
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);
  return (
    <section className="stack">
      <h2>Team & audit</h2>
      <section className="card padded">
        <p>
          Editors prepare drafts. Publishers can publish, schedule, feature and
          moderate. Content administrators also manage this team and the brand
          profile. These roles do not grant platform administration.
        </p>
        {error && <p role="alert">{error}</p>}
        <Form
          submit="Assign content role"
          onSubmit={async (f) => {
            if (!f.get("confirmed"))
              throw new Error("Confirm the account and role.");
            await contentRpc("manage_content_staff", {
              member_id: text(f, "member"),
              new_role: text(f, "role"),
            });
            await reload();
          }}
        >
          <Field label="Existing member UUID" name="member" required />
          <Field label="Content role" name="role">
            <select name="role">
              <option value="editor">Editor</option>
              <option value="publisher">Publisher</option>
              <option value="administrator">Content administrator</option>
            </select>
          </Field>
          <label className="checkbox-line">
            <input type="checkbox" name="confirmed" required /> I authorize this
            member to manage official WorkSays content with this role.
          </label>
        </Form>
        {team.map((s) => (
          <div className="review-item" key={s.user_id}>
            <strong>
              {s.display_name} · {s.role}
            </strong>
            <p>{s.user_id}</p>
            <Action
              className="outline"
              onClick={async () => {
                await contentRpc("manage_content_staff", {
                  member_id: s.user_id,
                  new_role: "remove",
                });
                await reload();
              }}
            >
              Remove content access
            </Action>
          </div>
        ))}
      </section>
      <section className="card padded">
        <h3>Latest 200 audit entries</h3>
        {audit.map((a) => (
          <p key={a.id}>
            {date(a.created_at)} · {a.action} · {a.record_id}
          </p>
        ))}
      </section>
    </section>
  );
}
function Moderation({ canPublish }: { canPublish: boolean }) {
  const [comments, setComments] = useState<
      { id: string; display_name: string; body: string; hidden: boolean }[]
    >([]),
    [reports, setReports] = useState<
      { id: string; post_id: string; reason: string; status: string }[]
    >([]),
    [error, setError] = useState("");
  const reload = useCallback(async () => {
    try {
      setComments(
        (await checked(
          supabase()
            .from("official_comments")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(100),
        )) ?? [],
      );
      setReports(
        (await checked(
          supabase()
            .from("official_reports")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(100),
        )) ?? [],
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load moderation.");
    }
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);
  return (
    <section className="stack">
      <h2>Comments & reports</h2>
      {error && <p role="alert">{error}</p>}
      {reports.map((r) => (
        <article className="card padded" key={r.id}>
          <Link href={`/worksays/posts/${r.post_id}`}>Reported post</Link>
          <p>{r.reason}</p>
          <span className="pill">{r.status}</span>
          {canPublish && (
            <div className="button-row">
              {["reviewed", "dismissed"].map((status) => (
                <Action
                  key={status}
                  className="outline"
                  onClick={async () => {
                    await checked(
                      supabase()
                        .from("official_reports")
                        .update({ status })
                        .eq("id", r.id),
                    );
                    await reload();
                  }}
                >
                  {status}
                </Action>
              ))}
            </div>
          )}
        </article>
      ))}
      {comments.map((c) => (
        <article className="card padded" key={c.id}>
          <strong>{c.display_name}</strong>
          <p>{c.body}</p>
          {canPublish && (
            <Action
              className="outline"
              onClick={async () => {
                await checked(
                  supabase()
                    .from("official_comments")
                    .update({ hidden: !c.hidden })
                    .eq("id", c.id),
                );
                await reload();
              }}
            >
              {c.hidden ? "Restore comment" : "Hide comment"}
            </Action>
          )}
        </article>
      ))}
    </section>
  );
}
function StudioInbox() {
  const [rows, setRows] = useState<
      {
        id: string;
        user_id: string;
        body: string;
        from_staff: boolean;
        created_at: string;
      }[]
    >([]),
    [recipient, setRecipient] = useState(""),
    [error, setError] = useState("");
  const reload = useCallback(async () => {
    try {
      setRows(
        (await checked(
          supabase()
            .from("official_messages")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(200),
        )) ?? [],
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load inbox.");
    }
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);
  return (
    <section className="card padded stack">
      <h2>Official inbox</h2>
      <Action className="outline" onClick={reload}>
        Refresh
      </Action>
      {error && <p role="alert">{error}</p>}
      <Field label="Conversation" name="recipient">
        <select
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
        >
          <option value="">Choose a member</option>
          {[...new Set(rows.map((r) => r.user_id))].map((id) => (
            <option key={id} value={id}>
              {id}
            </option>
          ))}
        </select>
      </Field>
      {rows
        .filter((r) => r.user_id === recipient)
        .reverse()
        .map((r) => (
          <div key={r.id} className="review-item">
            <strong>{r.from_staff ? "WorkSays team" : "Member"}</strong>
            <p>{r.body}</p>
            <small>{date(r.created_at)}</small>
          </div>
        ))}
      {recipient && (
        <Form
          submit="Reply as WorkSays"
          onSubmit={async (f) => {
            await checked(
              supabase()
                .from("official_messages")
                .insert({
                  user_id: recipient,
                  body: text(f, "body"),
                  from_staff: true,
                }),
            );
            await reload();
          }}
        >
          <Field
            label="Reply"
            name="body"
            type="textarea"
            required
            max={5000}
          />
        </Form>
      )}
    </section>
  );
}
function BrandEditor() {
  const [profile, setProfile] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    void supabase()
      .from("official_pages")
      .select("*")
      .single()
      .then((r) => {
        if (r.data) setProfile(r.data);
      });
  }, []);
  if (!profile) return <p>Loading brand profile…</p>;
  return (
    <section className="card padded stack">
      <h2>Brand profile</h2>
      <p>
        @worksays and the official badge are reserved platform identity. They
        cannot be assigned from a personal profile.
      </p>
      <Form
        onSubmit={async (f) => {
          await checked(
            supabase()
              .from("official_pages")
              .update({
                display_name: text(f, "display_name"),
                tagline: text(f, "tagline"),
                category: text(f, "category"),
                location: text(f, "location"),
                about: text(f, "about"),
              })
              .eq("username", "worksays"),
          );
        }}
      >
        {["display_name", "tagline", "category", "location", "about"].map(
          (name) => (
            <Field
              key={name}
              label={name.replaceAll("_", " ")}
              name={name}
              type={name === "about" ? "textarea" : "text"}
              max={name === "about" ? 3000 : 160}
              defaultValue={profile[name]}
              required
            />
          ),
        )}
      </Form>
    </section>
  );
}
