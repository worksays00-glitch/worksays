"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  BadgeCheck,
  Bookmark,
  Heart,
  MessageSquare,
  Share2,
  Repeat2,
  MapPin,
  Wrench,
  Users,
  BriefcaseBusiness,
} from "lucide-react";
import QRCode from "qrcode";
import { supabase, configured } from "@/lib/supabase";
import {
  localizedPost,
  rankOfficial,
  type OfficialPost,
  type OfficialMedia,
  type Stats,
} from "@/lib/official";
import { rtlLanguages } from "@/lib/i18n";
import { useWorkSays } from "./platform-provider";
import { Action, Empty, Field, Form, text } from "./ui";

export async function contentRpc<T>(
  name: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  const r = await supabase().rpc(name, args);
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
}
export async function checked<T>(
  request: PromiseLike<{ data: T; error: { message: string } | null }>,
) {
  const r = await request;
  if (r.error) throw new Error(r.error.message);
  return r.data;
}
const date = (value: string) =>
  new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
export function OfficialBadge() {
  return (
    <span className="official-badge">
      <BadgeCheck size={17} /> Official WorkSays
    </span>
  );
}
export function BrandMark() {
  return (
    <span className="official-logo" aria-label="WorkSays logo">
      Work<span>Says</span>
    </span>
  );
}
function visitor() {
  if (localStorage.getItem("worksays-analytics") !== "yes") return null;
  let id = sessionStorage.getItem("worksays-visitor");
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem("worksays-visitor", id);
  }
  return id;
}
export async function trackContent(
  pid: string | null,
  kind: string,
  seconds = 0,
) {
  if (!configured) return;
  const id = visitor();
  if (!id) return;
  await contentRpc("record_content_event", {
    pid,
    visitor: id,
    event_kind: kind,
    event_language: document.documentElement.lang || "en",
    watch_seconds: seconds,
  }).catch(() => {});
}
export function AnalyticsChoice() {
  const [choice, setChoice] = useState<string | null>(null);
  useEffect(
    () => setChoice(localStorage.getItem("worksays-analytics") ?? "ask"),
    [],
  );
  if (choice === null) return null;
  return (
    <details className="analytics-choice" open={choice === "ask"}>
      <summary>Optional audience measurement</summary>
      <p>
        Help improve WorkSays by counting views and clicks in this browser
        session. No advertising cookies, IP addresses or cross-site tracking.
        Raw events expire after 90 days. Registration attribution is optional
        too.
      </p>
      <div className="button-row">
        {[
          ["yes", "Allow measurement"],
          ["no", "No thanks"],
        ].map(([value, label]) => (
          <button
            key={value}
            className="outline small"
            onClick={() => {
              localStorage.setItem("worksays-analytics", value);
              if (value === "no") {
                sessionStorage.removeItem("worksays-visitor");
                sessionStorage.removeItem("worksays-referral");
              }
              setChoice(value);
            }}
          >
            {choice === value ? "✓ " : ""}
            {label}
          </button>
        ))}
      </div>
    </details>
  );
}
export function OfficialOnboarding() {
  const p = useWorkSays();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!p.userId || p.demo) return;
    setVisible(!localStorage.getItem(`worksays-welcome-${p.userId}`));
    const ref = sessionStorage.getItem("worksays-referral");
    if (ref && localStorage.getItem("worksays-analytics") === "yes") {
      void contentRpc("attribute_content_registration", { pid: ref })
        .then(() => sessionStorage.removeItem("worksays-referral"))
        .catch(() => {});
    }
  }, [p.userId, p.demo]);
  if (!visible) return null;
  return (
    <section className="card padded official-welcome">
      <OfficialBadge />
      <h2>Make room for good work.</h2>
      <p>
        Follow the official community for skills, stories and opportunities. You
        can unfollow or mute it anytime.
      </p>
      <div className="button-row">
        <FollowButton />
        <button
          onClick={() => {
            localStorage.setItem(`worksays-welcome-${p.userId}`, "done");
            setVisible(false);
          }}
        >
          Maybe later
        </button>
        <Link href="/worksays">Explore the community</Link>
      </div>
    </section>
  );
}
export function FollowButton() {
  const p = useWorkSays();
  const [row, setRow] = useState<{
    muted: boolean;
    newsletter: boolean;
  } | null>(null);
  const [ready, setReady] = useState(false);
  const reload = useCallback(async () => {
    if (!configured || !p.userId) return;
    const r = await supabase()
      .from("official_follows")
      .select("muted,newsletter")
      .eq("user_id", p.userId)
      .maybeSingle();
    if (!r.error) {
      setRow(r.data);
      setReady(true);
    }
  }, [p.userId]);
  useEffect(() => {
    void reload();
  }, [reload]);
  if (!p.userId || p.demo)
    return (
      <Link className="button primary" href="/register">
        Join to follow
      </Link>
    );
  return (
    <div className="button-row">
      <Action
        className={row ? "outline" : "primary"}
        disabled={!ready}
        onClick={async () => {
          if (row)
            await checked(
              supabase()
                .from("official_follows")
                .delete()
                .eq("user_id", p.userId!),
            );
          else
            await checked(
              supabase().from("official_follows").insert({ user_id: p.userId }),
            );
          localStorage.setItem(`worksays-welcome-${p.userId}`, "done");
          await reload();
        }}
      >
        {row ? "Following · Unfollow" : "+ Follow"}
      </Action>
      {row && (
        <>
          <Action
            className="outline"
            onClick={async () => {
              await checked(
                supabase()
                  .from("official_follows")
                  .update({ muted: !row.muted })
                  .eq("user_id", p.userId!),
              );
              await reload();
            }}
          >
            {row.muted ? "Unmute" : "Mute"}
          </Action>
          <Action
            className="outline"
            onClick={async () => {
              await checked(
                supabase()
                  .from("official_follows")
                  .update({ newsletter: !row.newsletter })
                  .eq("user_id", p.userId!),
              );
              await reload();
            }}
          >
            {row.newsletter
              ? "Unsubscribe from newsletter"
              : "Subscribe to newsletter"}
          </Action>
        </>
      )}
    </div>
  );
}

export function OfficialPage({ postId }: { postId?: string }) {
  const [profile, setProfile] = useState<{
      about: string;
      tagline: string;
      display_name: string;
      category: string;
      location: string;
    } | null>(null),
    [stats, setStats] = useState<Stats | null>(null),
    [tab, setTab] = useState("Home"),
    [qr, setQr] = useState("");
  const p = useWorkSays();
  useEffect(() => {
    if (!configured) return;
    void supabase()
      .from("official_pages")
      .select("*")
      .eq("username", "worksays")
      .single()
      .then((r) => {
        if (r.data) setProfile(r.data);
      });
    void contentRpc<Stats>("official_stats")
      .then(setStats)
      .catch(() => {});
    void trackContent(null, "profile_visit");
    void QRCode.toDataURL(`${window.location.origin}/worksays`, {
      width: 180,
      margin: 2,
    }).then(setQr);
  }, []);
  return (
    <div className="official-layout">
      <section className="official-main">
        <section className="card official-profile">
          <div className="official-cover">
            <span className="eyebrow">
              SHOW YOUR SKILLS. BUILD YOUR FUTURE.
            </span>
            <h1>
              Let Your
              <br />
              Work Speak<span>.</span>
            </h1>
            <div className="craft-icons" aria-hidden="true">
              <Wrench />
              <Users />
              <BriefcaseBusiness />
            </div>
          </div>
          <div className="official-profile-body">
            <BrandMark />
            <div className="official-identity">
              <h2>
                {profile?.display_name ?? "WorkSays"}{" "}
                <BadgeCheck aria-label="Official platform account" />
              </h2>
              <p>@worksays · Official WorkSays Community</p>
              <p>{profile?.tagline ?? "Let Your Work Speak."}</p>
              <p>
                {profile?.category ??
                  "Professional Networking · Skilled Workers · Job Opportunities"}
              </p>
              <p>
                <MapPin size={16} /> {profile?.location ?? "India — Global"} ·{" "}
                {stats
                  ? `${stats.followers} followers`
                  : "Official Platform Account"}
              </p>
            </div>
            <div className="button-row">
              <FollowButton />
              <Link href="/messages?official=1" className="button outline">
                Message
              </Link>
              {!p.userId && (
                <Link href="/register" className="button primary">
                  Join WorkSays
                </Link>
              )}
            </div>
          </div>
          <nav className="official-tabs" aria-label="Official profile sections">
            {[
              "Home",
              "About",
              "Posts",
              "Videos",
              "Photos",
              "Articles",
              "Jobs",
            ].map((name) => (
              <button
                key={name}
                aria-current={tab === name ? "page" : undefined}
                className={tab === name ? "active" : ""}
                onClick={() => setTab(name)}
              >
                {name}
              </button>
            ))}
          </nav>
        </section>
        {tab === "About" ? (
          <section className="card padded">
            <h2>Skills deserve a stage.</h2>
            <p className="preserve-lines">
              {profile?.about ??
                "Connecting skills with opportunities. Discover real talent, inspiring work and career opportunities."}
            </p>
            <p>Join the community. Showcase your skills. Build your future.</p>
          </section>
        ) : (
          <OfficialFeed
            postId={postId}
            kind={
              tab === "Videos"
                ? "video"
                : tab === "Photos"
                  ? "images"
                  : tab === "Articles"
                    ? "article"
                    : tab === "Jobs"
                      ? "job"
                      : undefined
            }
            profile
          />
        )}
      </section>
      <aside className="official-sidebar">
        <section className="card padded">
          <OfficialBadge />
          <h2>Good work deserves to be seen.</h2>
          <p>
            Real skills. Shared knowledge. A stronger professional community.
          </p>
          <p>Share original work or media you have permission to publish.</p>
          <Link
            className="button primary"
            href={p.userId ? "/profile/edit" : "/register"}
          >
            Create your free profile
          </Link>
        </section>
        {qr && (
          <section className="card padded">
            <h3>Take the community with you</h3>
            <img
              width="180"
              height="180"
              src={qr}
              alt="QR code linking to the official WorkSays profile"
            />
            <a
              className="button outline"
              href={qr}
              download="worksays-profile-qr.png"
            >
              Download QR code
            </a>
            <ShareLinks
              url="/worksays"
              title="WorkSays — Let Your Work Speak."
            />
          </section>
        )}
        <AnalyticsChoice />
      </aside>
    </div>
  );
}

export function OfficialFeed({
  postId,
  kind,
  profile = false,
  saved = false,
  search = "",
  repostedBy,
}: {
  postId?: string;
  kind?: string;
  profile?: boolean;
  saved?: boolean;
  search?: string;
  repostedBy?: string;
}) {
  const p = useWorkSays();
  const [posts, setPosts] = useState<OfficialPost[]>([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [limit, setLimit] = useState(10);
  const [reposts, setReposts] = useState<
    { post_id: string; display_name: string }[]
  >([]);
  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!configured) {
        setLoading(false);
        return;
      }
      try {
        let query = supabase()
          .from("official_posts")
          .select("*")
          .eq("state", "published")
          .order("published_at", { ascending: false })
          .limit(100);
        if (postId) query = query.eq("id", postId);
        if (kind) query = query.eq("kind", kind);
        let rows = (await checked(query)) as OfficialPost[];
        if (p.userId && !p.demo) {
          const shared = await contentRpc<
            { post_id: string; display_name: string }[]
          >("official_reposts", { member_id: repostedBy ?? null });
          if (!cancelled) setReposts(shared);
          if (repostedBy)
            rows = rows.filter((row) =>
              shared.some((s) => s.post_id === row.id),
            );
        }
        if (saved && p.userId) {
          const ids = await checked(
            supabase()
              .from("official_engagements")
              .select("post_id")
              .eq("user_id", p.userId)
              .eq("kind", "save"),
          );
          rows = rows.filter((row) => ids?.some((i) => i.post_id === row.id));
        }
        if (!profile && !postId && !saved && !repostedBy && p.userId) {
          const follow = await checked(
            supabase()
              .from("official_follows")
              .select("muted")
              .eq("user_id", p.userId)
              .maybeSingle(),
          );
          if (follow?.muted) rows = [];
          else
            rows = rankOfficial(
              rows,
              p.me?.skills ?? [],
              p.me?.city ?? "",
              p.me?.language ?? "en",
            );
        } else rows.sort((a, b) => Number(b.pinned) - Number(a.pinned));
        if (!profile && !postId && !saved && !repostedBy) {
          const seen: string[] = JSON.parse(
            sessionStorage.getItem("worksays-seen-promotions") ?? "[]",
          );
          rows = rows.filter(
            (row) => row.kind !== "banner" || !seen.includes(row.id),
          );
        }
        if (!cancelled) {
          setPosts(rows);
          setError("");
        }
      } catch (e) {
        if (!cancelled)
          setError(
            e instanceof Error ? e.message : "Could not load official posts.",
          );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [
    postId,
    kind,
    profile,
    saved,
    repostedBy,
    p.userId,
    p.me?.language,
    p.me?.city,
    JSON.stringify(p.me?.skills),
  ]);
  if (error)
    return (
      <div role="alert" className="notice">
        Official content is temporarily unavailable. {error}
      </div>
    );
  if (loading)
    return profile ? <p aria-busy="true">Loading official content…</p> : null;
  const visible = posts.filter((post) =>
    `${post.title} ${post.body} ${post.tags.join(" ")} ${post.skills.join(" ")}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  if (!visible.length)
    return profile ? (
      <section className="card">
        <Empty
          title={postId ? "Post unavailable" : "The next story starts here"}
        >
          {postId
            ? "This post may be private, archived or not published yet."
            : "Official posts will appear here when the team publishes them."}
        </Empty>
      </section>
    ) : null;
  return (
    <section className="official-feed" aria-label="Official WorkSays posts">
      {visible.slice(0, profile || saved ? limit : 3).map((post) => (
        <div key={post.id}>
          {!profile && reposts.some((r) => r.post_id === post.id) && (
            <p className="muted">
              Reposted by{" "}
              {reposts
                .filter((r) => r.post_id === post.id)
                .map((r) => r.display_name)
                .join(", ")}
            </p>
          )}
          <OfficialPostCard post={post} />
        </div>
      ))}
      {(profile || saved) && visible.length > limit && (
        <button className="outline" onClick={() => setLimit((n) => n + 10)}>
          Load more official posts
        </button>
      )}
    </section>
  );
}
export function ShareLinks({
  url,
  title,
  postId,
}: {
  url: string;
  title: string;
  postId?: string;
}) {
  const [absolute, setAbsolute] = useState(""),
    [copied, setCopied] = useState(false);
  useEffect(
    () => setAbsolute(new URL(url, window.location.origin).href),
    [url],
  );
  return (
    <details className="share-links">
      <summary>
        <Share2 size={16} /> Share
      </summary>
      <div className="button-row">
        <Action
          className="outline small"
          onClick={async () => {
            await navigator.clipboard.writeText(absolute);
            setCopied(true);
            await trackContent(postId ?? null, "share");
          }}
        >
          {copied ? "Link copied" : "Copy link / Instagram"}
        </Action>
        <Action
          className="outline small"
          onClick={async () => {
            if (navigator.share)
              await navigator.share({ url: absolute, title });
            else {
              await navigator.clipboard.writeText(absolute);
              setCopied(true);
            }
            await trackContent(postId ?? null, "share");
          }}
        >
          Share to apps
        </Action>
        {[
          [
            "WhatsApp",
            `https://wa.me/?text=${encodeURIComponent(title + " " + absolute)}`,
          ],
          [
            "Facebook",
            `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(absolute)}`,
          ],
          [
            "LinkedIn",
            `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(absolute)}`,
          ],
        ].map(([name, href]) => (
          <a
            key={name}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="button outline small"
            onClick={() => void trackContent(postId ?? null, "share")}
          >
            {name}
          </a>
        ))}
      </div>
    </details>
  );
}

export function OfficialPostCard({ post }: { post: OfficialPost }) {
  const p = useWorkSays();
  const [stats, setStats] = useState<Stats | null>(null),
    [media, setMedia] = useState<OfficialMedia[]>([]),
    [engagements, setEngagements] = useState<string[]>([]),
    [comments, setComments] = useState<
      { id: string; user_id: string; display_name: string; body: string }[]
    >([]),
    [showComments, setShowComments] = useState(false),
    [translated, setTranslated] = useState(true),
    [language, setLanguage] = useState("en"),
    [choice, setChoice] = useState<number | null>(null),
    [report, setReport] = useState(false),
    [problem, setProblem] = useState("");
  const ref = useRef<HTMLElement>(null);
  const reload = useCallback(async () => {
    if (!configured || !post.id) return;
    try {
      setStats(await contentRpc<Stats>("official_stats", { pid: post.id }));
      setMedia(
        (await checked(
          supabase()
            .from("official_media")
            .select("*")
            .eq("post_id", post.id)
            .order("position"),
        )) ?? [],
      );
      setComments(
        (await checked(
          supabase()
            .from("official_comments")
            .select("id,user_id,display_name,body")
            .eq("post_id", post.id)
            .eq("hidden", false)
            .order("created_at")
            .limit(100),
        )) ?? [],
      );
      if (p.userId && !p.demo) {
        setEngagements(
          (
            await checked(
              supabase()
                .from("official_engagements")
                .select("kind")
                .eq("post_id", post.id)
                .eq("user_id", p.userId),
            )
          )?.map((x) => x.kind) ?? [],
        );
        setChoice(
          (
            await checked(
              supabase()
                .from("official_votes")
                .select("choice")
                .eq("post_id", post.id)
                .eq("user_id", p.userId)
                .maybeSingle(),
            )
          )?.choice ?? null,
        );
      }
      setProblem("");
    } catch (e) {
      setProblem(
        e instanceof Error ? e.message : "Could not load post details.",
      );
    }
  }, [post.id, p.userId, p.demo]);
  useEffect(() => {
    void reload();
    setLanguage(localStorage.getItem("worksays-language") ?? "en");
    const sync = () =>
      setLanguage(localStorage.getItem("worksays-language") ?? "en");
    window.addEventListener("worksays-language", sync);
    return () => window.removeEventListener("worksays-language", sync);
  }, [reload]);
  useEffect(() => {
    if (!ref.current) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          timer = setTimeout(() => {
            void trackContent(post.id, "impression");
            if (post.kind === "banner") {
              const seen: string[] = JSON.parse(
                sessionStorage.getItem("worksays-seen-promotions") ?? "[]",
              );
              sessionStorage.setItem(
                "worksays-seen-promotions",
                JSON.stringify([...new Set([...seen, post.id])].slice(-100)),
              );
            }
            observer.disconnect();
          }, 1000);
        } else if (timer) clearTimeout(timer);
      },
      { threshold: 0.5 },
    );
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [post.id]);
  const copy = localizedPost(post, translated ? language : post.language);
  const actualLanguage =
    translated && post.translations[language] ? language : post.language;
  async function engage(kind: string) {
    if (!p.userId) {
      window.location.assign(
        `/login?next=${encodeURIComponent(`/worksays/posts/${post.id}`)}`,
      );
      return;
    }
    if (p.demo) throw new Error("Sign in with a live account to engage.");
    if (engagements.includes(kind))
      await checked(
        supabase()
          .from("official_engagements")
          .delete()
          .match({ post_id: post.id, user_id: p.userId, kind }),
      );
    else
      await checked(
        supabase()
          .from("official_engagements")
          .insert({ post_id: post.id, user_id: p.userId, kind }),
      );
    await reload();
  }
  return (
    <article ref={ref} className="card official-post">
      <header className="post-heading">
        <BrandMark />
        <div>
          <Link href="/worksays">
            <strong>WorkSays</strong>
          </Link>
          <OfficialBadge />
          <small>
            {date(post.published_at ?? post.created_at)} ·{" "}
            {post.kind.replaceAll("_", " ")} {post.pinned ? "· Pinned" : ""}{" "}
            {post.featured ? "· Featured" : ""}
          </small>
        </div>
      </header>
      <div
        className="official-copy"
        lang={actualLanguage}
        dir={rtlLanguages.includes(actualLanguage) ? "rtl" : "ltr"}
      >
        {copy.title && (
          <h2>
            <Link href={`/worksays/posts/${post.id}`}>{copy.title}</Link>
          </h2>
        )}
        <p className="preserve-lines">{copy.body}</p>
      </div>
      {post.translations[language] && language !== post.language && (
        <button
          className="text-button"
          onClick={() => setTranslated(!translated)}
        >
          {translated ? "See original" : "See translation"}
        </button>
      )}
      <div className="tag-list">
        {[...post.tags, ...post.skills].map((tag, i) => (
          <span className="pill" key={i}>
            #{tag}
          </span>
        ))}
      </div>
      {post.mentions.length > 0 && (
        <div className="tag-list">
          {post.mentions.map((id) => (
            <Link key={id} href={`/profile/${id}`}>
              @
              {p.data.profiles.find((x) => x.id === id)?.display_name ??
                "Community member"}
            </Link>
          ))}
        </div>
      )}
      <div className="official-media-grid">
        {media
          .filter((m) => m.purpose === "attachment")
          .map((m) => (
            <MediaAsset
              key={m.id}
              media={m}
              companions={media}
              postId={post.id}
            />
          ))}
      </div>
      {post.kind === "poll" && (
        <fieldset className="official-poll">
          <legend>{post.title || "Community poll"}</legend>
          {post.poll_options.map((option, i) => (
            <Action
              key={i}
              className={`outline full ${choice === i ? "selected" : ""}`}
              disabled={
                !p.userId ||
                p.demo ||
                !!(
                  post.poll_ends_at &&
                  Date.parse(post.poll_ends_at) <= Date.now()
                )
              }
              onClick={async () => {
                if (choice === null)
                  await checked(
                    supabase().from("official_votes").insert({
                      post_id: post.id,
                      user_id: p.userId,
                      choice: i,
                    }),
                  );
                else
                  await checked(
                    supabase()
                      .from("official_votes")
                      .update({ choice: i })
                      .match({ post_id: post.id, user_id: p.userId! }),
                  );
                await reload();
              }}
            >
              {choice === i ? "✓ " : ""}
              {option} · {stats?.votes?.[String(i)] ?? 0} votes
            </Action>
          ))}
          <small>
            {post.poll_ends_at
              ? `Voting closes ${new Date(post.poll_ends_at).toLocaleString()}`
              : ""}
          </small>
        </fieldset>
      )}
      {post.link_url && (
        <a
          className="button outline"
          href={post.link_url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => void trackContent(post.id, "link")}
        >
          Open related link
        </a>
      )}
      {!p.userId && post.cta !== "none" && (
        <Link
          className="button primary full"
          href={`/register?ref=${post.id}`}
          onClick={() => {
            if (visitor()) sessionStorage.setItem("worksays-referral", post.id);
            void trackContent(post.id, "join");
          }}
        >
          {post.cta === "employer"
            ? "Find skilled talent"
            : post.cta === "customer"
              ? "Find your next professional"
              : "Create your free profile"}
        </Link>
      )}
      {stats && (
        <p className="muted">
          {stats.likes} likes · {stats.comments} comments · {stats.reposts}{" "}
          reposts
        </p>
      )}
      {problem && <p role="alert">{problem}</p>}
      <div className="official-actions">
        <Action
          className={engagements.includes("like") ? "selected" : ""}
          onClick={() => engage("like")}
        >
          <Heart size={17} /> Like
        </Action>
        <button onClick={() => setShowComments(!showComments)}>
          <MessageSquare size={17} /> Comment
        </button>
        <Action
          className={engagements.includes("save") ? "selected" : ""}
          onClick={() => engage("save")}
        >
          <Bookmark size={17} /> Save
        </Action>
        <Action
          className={engagements.includes("repost") ? "selected" : ""}
          onClick={() => engage("repost")}
        >
          <Repeat2 size={17} /> Repost
        </Action>
        <ShareLinks
          url={`/worksays/posts/${post.id}`}
          title={post.title || "WorkSays"}
          postId={post.id}
        />
      </div>
      {engagements.includes("repost") && (
        <small>Shared with your network in the official feed.</small>
      )}
      {showComments && (
        <section className="official-comments">
          <h3>Conversation</h3>
          {comments.map((c) => (
            <div className="review-item" key={c.id}>
              <strong>{c.display_name}</strong>
              <p>{c.body}</p>
              {c.user_id === p.userId && (
                <Action
                  className="text-button"
                  onClick={async () => {
                    await checked(
                      supabase()
                        .from("official_comments")
                        .delete()
                        .eq("id", c.id),
                    );
                    await reload();
                  }}
                >
                  Delete my comment
                </Action>
              )}
            </div>
          ))}
          {p.userId && !p.demo ? (
            <Form
              submit="Add comment"
              onSubmit={async (f) => {
                await checked(
                  supabase()
                    .from("official_comments")
                    .insert({
                      post_id: post.id,
                      user_id: p.userId,
                      body: text(f, "body"),
                    }),
                );
                await reload();
              }}
            >
              <Field
                label="Your comment"
                name="body"
                type="textarea"
                required
                max={2000}
              />
            </Form>
          ) : (
            <Link href="/login">Sign in to comment</Link>
          )}
        </section>
      )}
      <button className="text-button" onClick={() => setReport(!report)}>
        Report content
      </button>
      {report && (
        <Form
          submit="Send report"
          onSubmit={async (f) => {
            if (!p.userId || p.demo)
              throw new Error("Sign in to report content.");
            await checked(
              supabase()
                .from("official_reports")
                .insert({
                  post_id: post.id,
                  user_id: p.userId,
                  reason: text(f, "reason"),
                }),
            );
            setReport(false);
          }}
        >
          <Field
            label="Reason (at least 10 characters)"
            name="reason"
            type="textarea"
            required
          />
        </Form>
      )}
    </article>
  );
}
export function MediaAsset({
  media,
  companions = [],
  postId,
}: {
  media: OfficialMedia;
  companions?: OfficialMedia[];
  postId?: string;
}) {
  const [url, setUrl] = useState(""),
    [poster, setPoster] = useState(""),
    [tracks, setTracks] = useState<{ url: string; language: string }[]>([]);
  const last = useRef(0),
    watch = useRef(0),
    videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    let alive = true;
    async function load() {
      const r = await supabase()
        .storage.from("worksays-official")
        .createSignedUrl(media.path, 900);
      if (alive && r.data) setUrl(r.data.signedUrl);
      const thumb = companions.find((m) => m.purpose === "thumbnail");
      if (thumb) {
        const t = await supabase()
          .storage.from("worksays-official")
          .createSignedUrl(thumb.path, 900);
        if (alive && t.data) setPoster(t.data.signedUrl);
      }
      const all = await Promise.all(
        companions
          .filter((m) => m.purpose === "subtitles")
          .map(async (m) => {
            const t = await supabase()
              .storage.from("worksays-official")
              .createSignedUrl(m.path, 900);
            return { url: t.data?.signedUrl ?? "", language: m.language };
          }),
      );
      if (alive) setTracks(all);
    }
    void load();
    const interval = setInterval(() => void load(), 12 * 60 * 1000);
    return () => {
      alive = false;
      clearInterval(interval);
    };
  }, [media.path, JSON.stringify(companions.map((m) => m.path))]);
  useEffect(() => {
    const timer = setInterval(() => {
      const v = videoRef.current;
      if (
        v &&
        !v.paused &&
        !v.ended &&
        document.visibilityState === "visible"
      ) {
        watch.current++;
        if (watch.current >= 30 && postId) {
          void trackContent(postId, "watch", 30);
          watch.current = 0;
        }
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [postId]);
  if (!url)
    return (
      <p className="muted">
        Loading {media.mime.startsWith("video") ? "video" : "media"}…
      </p>
    );
  if (media.mime.startsWith("image"))
    return <img src={url} alt={media.alt || media.name} loading="lazy" />;
  if (media.mime.startsWith("video"))
    return (
      <video
        ref={videoRef}
        controls
        playsInline
        preload="metadata"
        poster={poster || undefined}
        crossOrigin="anonymous"
        onTimeUpdate={(e) => {
          if (e.currentTarget.currentTime >= 3 && !last.current && postId) {
            last.current = 1;
            void trackContent(postId, "video_view");
          }
        }}
      >
        {<source src={url} type={media.mime} />}{" "}
        {tracks.map((t) => (
          <track
            key={t.language}
            src={t.url}
            kind="subtitles"
            srcLang={t.language}
            label={t.language}
          />
        ))}
        Your browser does not support this video.
      </video>
    );
  return (
    <a href={url} target="_blank" rel="noopener noreferrer">
      {media.name}
    </a>
  );
}
export function OfficialInbox() {
  const p = useWorkSays();
  const [rows, setRows] = useState<
      { id: string; body: string; from_staff: boolean; created_at: string }[]
    >([]),
    [error, setError] = useState("");
  const refresh = useCallback(async () => {
    if (!configured || !p.userId) return;
    try {
      setRows(
        (await checked(
          supabase()
            .from("official_messages")
            .select("*")
            .eq("user_id", p.userId)
            .order("created_at")
            .limit(100),
        )) ?? [],
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load messages.");
    }
  }, [p.userId]);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return (
    <section className="card padded stack">
      <OfficialBadge />
      <h2>Message the WorkSays team</h2>
      <p>
        Your conversation is visible only to you and authorized WorkSays content
        staff.
      </p>
      <Action className="outline" onClick={refresh}>
        Refresh messages
      </Action>
      {error && <p role="alert">{error}</p>}
      {rows.map((m) => (
        <div key={m.id} className={`message ${m.from_staff ? "" : "sent"}`}>
          <strong>{m.from_staff ? "WorkSays team" : "You"}</strong>
          <p>{m.body}</p>
          <small>{new Date(m.created_at).toLocaleString()}</small>
        </div>
      ))}
      <Form
        submit="Send to WorkSays"
        onSubmit={async (f) => {
          if (p.demo || !p.userId)
            throw new Error("Sign in to message WorkSays.");
          await checked(
            supabase()
              .from("official_messages")
              .insert({ user_id: p.userId, body: text(f, "body") }),
          );
          await refresh();
        }}
      >
        <Field
          label="Message to WorkSays"
          name="body"
          type="textarea"
          max={5000}
          required
        />
      </Form>
    </section>
  );
}

