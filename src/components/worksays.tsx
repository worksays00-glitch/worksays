"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Home,
  Users,
  BriefcaseBusiness,
  MessageSquare,
  Bell,
  UserRound,
  Search,
  Bookmark,
  Wrench,
  Settings,
  ShieldCheck,
  MapPin,
  TrendingUp,
  Plus,
  ThumbsUp,
  Send,
  LogOut,
  Menu,
  Globe,
  Flag,
} from "lucide-react";
import { useWorkSays } from "./platform-provider";
import { Avatar, Action, Empty, Field, Form, text, money } from "./ui";
import { Auth } from "./auth";
import { Phase1Setup } from "./phase1-setup";
import "@/styles/onboarding.css";
import "@/styles/phase1.css";
import { GuidedSetup, RoleHome } from "./guided-setup";
import { PublicExplore } from "./public-explore";
import "@/styles/social-feed.css";
import {
  Jobs,
  Network,
  ProfilePage,
  Messages,
  Services,
  Bookings,
  SettingsPage,
  VerificationPage,
  AdminPage,
  EmployerPage,
  SupportPage,
} from "./workspace-pages";
import { MemberComposer, MemberPostMedia } from "./member-composer";
import { supabase } from "@/lib/supabase";
import { useTranslations } from "next-intl";
import media from "@/lib/design-media.json";
import type { Post } from "@/lib/demo";
import {
  OfficialPage,
  OfficialFeed,
  OfficialOnboarding,
  OfficialInbox,
  contentRpc,
} from "./official-community";
import { ContentStudio } from "./content-studio";

const nav = [
  ["", "Home", Home],
  ["network", "My Network", Users],
  ["create", "Post", Plus],
  ["messages", "Messaging", MessageSquare],
  ["notifications", "Notifications", Bell],
  ["profile", "Me", UserRound],
] as const;
export default function WorkSays({ route }: { route: string }) {
  const p = useWorkSays(),
    router = useRouter();
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    if (
      !p.loading &&
      p.userId &&
      p.needsSetup &&
      ![
        "onboarding",
        "login",
        "register",
        "reset-password",
        "update-password",
      ].includes(route) &&
      !route.startsWith("worksays")
    )
      router.replace("/onboarding");
  }, [p.loading, p.userId, p.needsSetup, route, router]);
  const [studioUser, setStudioUser] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    setStudioUser(null);
    if (p.userId && !p.demo) {
      void contentRpc<string | null>("content_role")
        .then((role) => {
          if (active && role) setStudioUser(p.userId);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [p.userId, p.demo]);
  const canUseStudio = !!p.userId && studioUser === p.userId;
  const translateNavigation = useTranslations("navigation");
  const unread = p.data.notifications.filter((n) => !n.read_at).length;
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="topbar">
        <div className="header-inner">
          <Link className="brand" href="/" aria-label="WorkSays home">
            <span>
              Work<span>Says</span>
            </span>
          </Link>
          <form
            className="global-search"
            onSubmit={(e) => {
              e.preventDefault();
              const q = text(new FormData(e.currentTarget), "q");
              router.push(`/workers?q=${encodeURIComponent(q)}`);
            }}
          >
            <Search size={18} />
            <input
              name="q"
              aria-label="Search workers"
              placeholder="Search workers, skills…"
            />
          </form>
          <nav className="desktop-nav" aria-label="Primary navigation">
            {nav.map(([url, label, Icon], i) => (
              <Link
                href={`/${url}`}
                key={url}
                className={route === url ? "active" : ""}
                aria-current={route === url ? "page" : undefined}
              >
                <span className="nav-icon">
                  <Icon size={22} />
                  {url === "notifications" && unread > 0 && (
                    <b className="badge-count">{unread}</b>
                  )}
                </span>
                <span>
                  {url === "create" ? "Post" : translateNavigation(String(i))}
                </span>
              </Link>
            ))}
          </nav>
          <button
            className="mobile-menu icon-button"
            onClick={() => setMenu(!menu)}
            aria-label="Toggle menu"
            aria-expanded={menu}
          >
            <Menu />
          </button>
          <Link
            className="header-avatar"
            href={p.userId ? "/profile" : "/login"}
            aria-label={p.userId ? "Your profile" : "Sign in"}
          >
            <Avatar profile={p.me} />
          </Link>
        </div>
      </header>
      {menu && (
        <nav className="mobile-drawer" aria-label="More navigation">
          {[
            ["profile", "My profile"],
            ["profile/edit", "Edit profile"],
            ["saved", "Saved posts"],
            ["notifications", "Notifications"],
            ["settings", "Settings"],
            ["support", "Help & support"],
            ["worksays", "Official WorkSays"],
            ...(canUseStudio
              ? [["admin/content-studio", "Content Studio"]]
              : []),
          ].map(([url, label]) => (
            <Link key={url} href={`/${url}`} onClick={() => setMenu(false)}>
              {label}
            </Link>
          ))}
        </nav>
      )}
      {p.demo && (
        <div className="demo-banner">
          <span>DEMO PREVIEW</span> Fictional people and opportunities. Changes
          stay in this tab; no real bookings or messages are sent.
        </div>
      )}
      <main id="main" className="page-container">
        {p.error && (
          <div className="notice error-notice" role="alert">
            {p.error}
            <Action onClick={p.refresh}>Retry</Action>
          </div>
        )}
        {p.loading ? (
          <div className="loading" aria-busy="true">
            Loading your community…
          </div>
        ) : ["login", "register", "reset-password", "update-password"].includes(
            route,
          ) ? (
          <Auth mode={route} />
        ) : route === "worksays" || route.startsWith("worksays/posts/") ? (
          <OfficialPage
            postId={
              route.startsWith("worksays/posts/")
                ? route.split("/")[2]
                : undefined
            }
          />
        ) : !p.userId &&
          (route === "" || route === "workers" || route === "network") ? (
          <PublicExplore />
        ) : !p.userId ? (
          <Auth mode="login" studio={route === "admin/content-studio"} />
        ) : route === "onboarding" || p.needsSetup ? (
          p.me ? (
            <Phase1Setup key={p.userId} />
          ) : (
            <p role="status">Loading your profile…</p>
          )
        ) : route === "create" ? (
          <div className="social-feed">
            <MemberComposer />
          </div>
        ) : route === "" || route === "saved" ? (
          <div className="social-feed">
            {route === "" ? (
              <>
                <section className="web-worker-search card padded"><h1>Find the right worker nearby</h1><p>Search by trade and area. See their work, then connect.</p><form action="/workers" className="phase-search"><input name="q" aria-label="Trade" placeholder="Trade, e.g. electrician"/><input name="area" aria-label="Area" placeholder="Area or city"/><button className="primary">Find workers</button></form></section>
                <Link href="/create" className="card start-post">
                  <strong>Share your work</strong>
                  <span>Photo / Video +</span>
                </Link>
                <div className="feed-sort">
                  <span>Your community, your craft</span>
                  <span>Latest posts</span>
                </div>
              </>
            ) : (
              <h1>Saved posts</h1>
            )}
            <Feed saved={route === "saved"} />
            <OfficialFeed saved={route === "saved"} />
            <details className="card padded">
              <summary>More options</summary>
              <Link href="/jobs">Jobs and hiring tools</Link>
            </details>
          </div>
        ) : route === "jobs" || route === "jobs/new" ? (
          <Jobs create={route === "jobs/new"} />
        ) : route === "network" || route === "workers" ? (
          <>
            <OfficialSearch />
            <Network discover={route === "workers"} />
          </>
        ) : route === "profile" || route.startsWith("profile/") ? (
          <ProfilePage route={route} />
        ) : route === "messages" ? (
          <>
            <OfficialInbox />
            <Messages />
          </>
        ) : route === "notifications" ? (
          <Notifications />
        ) : route === "services" ? (
          <Services />
        ) : route === "bookings" ? (
          <Bookings />
        ) : route === "settings" ? (
          <SettingsPage />
        ) : route === "verification" ? (
          <VerificationPage />
        ) : route === "admin/content-studio" ? (
          <ContentStudio />
        ) : route === "admin" ? (
          <AdminPage />
        ) : route === "employer" ? (
          <EmployerPage />
        ) : route === "support" ? (
          <SupportPage />
        ) : route === "legal" ? (
          <Legal />
        ) : (
          <div className="card padded">
            <h1>
              {route === "groups"
                ? "Trade communities"
                : "Learning & development"}
            </h1>
            <Empty title="This part of WorkSays is being built">
              Groups, courses, progress tracking and certificates are not
              available yet. Connect with professionals through My Network in
              the meantime.
            </Empty>
            <Link className="button primary" href="/network">
              Explore your network
            </Link>
          </div>
        )}
      </main>
      <nav className="bottom-nav" aria-label="Mobile navigation">
        {nav
          .filter(([url]) => url !== "notifications")
          .map(([url, label, Icon]) => (
            <Link
              key={url}
              href={`/${url}`}
              className={
                route === url ||
                (url === "profile" && route.startsWith("profile/"))
                  ? "active"
                  : ""
              }
            >
              <Icon size={21} />
              <span>{label === "My Network" ? "Network" : label}</span>
            </Link>
          ))}
      </nav>
      <footer className="site-footer">
        <Link href="/support">Help & support</Link>
        <Link href="/legal">Privacy & terms · draft</Link>
        <span>© {new Date().getFullYear()} WorkSays</span>
      </footer>
    </>
  );
}
function OfficialSearch() {
  const [query, setQuery] = useState("");
  useEffect(
    () => setQuery(new URLSearchParams(window.location.search).get("q") ?? ""),
    [],
  );
  return (
    <section className="card padded">
      <Link href="/worksays">
        <strong>WorkSays · Official community</strong>
      </Link>
      {query && <OfficialFeed search={query} />}
    </section>
  );
}
function LeftRail({ canUseStudio }: { canUseStudio: boolean }) {
  const { me, demo } = useWorkSays();
  return (
    <aside className="left-rail">
      <section className="card profile-summary">
        <div
          className="cover-photo"
          style={{ backgroundImage: `url(${media[1]})` }}
        />
        <div className="summary-details">
          <Avatar profile={me} large />
          <h2>
            <Link href="/profile">{me?.display_name}</Link>
          </h2>
          <p>{me?.headline || "Your skills deserve to be seen"}</p>
          <p className="location">
            <MapPin size={14} />
            {me?.city || "Add your city"}
          </p>
          {me?.available && (
            <span className="pill green">
              <BriefcaseBusiness size={13} /> Open to work
            </span>
          )}
        </div>
        <div className="profile-links">
          <Link href="/profile/edit">
            <UserRound size={17} />
            Complete your profile
          </Link>
          <Link href="/saved">
            <Bookmark size={17} />
            Saved posts
          </Link>
          <Link href="/services">
            <Wrench size={17} />
            Services & direct hiring
          </Link>
        </div>
      </section>
      <section className="card rail-links">
        <h3>Your workspace</h3>
        <Link href="/worksays">
          <ShieldCheck size={17} />
          Official WorkSays
        </Link>
        {canUseStudio && (
          <Link href="/admin/content-studio">
            <Wrench size={17} />
            Content Studio
          </Link>
        )}
        <Link href="/workers">
          <Users size={17} />
          Find skilled professionals
        </Link>
        <Link href="/bookings">
          <BriefcaseBusiness size={17} />
          My bookings
        </Link>
        <Link href="/verification">
          <ShieldCheck size={17} />
          Verification center
        </Link>
        <Link href="/settings">
          <Settings size={17} />
          Settings & language
        </Link>
        <Link href="/support">
          <MessageSquare size={17} />
          Help & support
        </Link>
      </section>
      {demo && (
        <p className="rail-note">
          Explore the experience with fictional data. Live accounts will start
          with an empty, personal workspace.
        </p>
      )}
    </aside>
  );
}
function RightRail() {
  const { data, write, userId } = useWorkSays();
  return (
    <aside className="right-rail">
      <section className="card padded">
        <h3>Add to your network</h3>
        {data.profiles
          .filter((p) => p.id !== userId)
          .slice(2, 4)
          .map((profile) => {
            const exists = data.connections.some(
              (c) =>
                [c.requester, c.recipient].includes(profile.id) &&
                [c.requester, c.recipient].includes(userId!),
            );
            return (
              <div className="recommendation" key={profile.id}>
                <Avatar profile={profile} />
                <div>
                  <Link href={`/profile/${profile.id}`}>
                    <strong>{profile.display_name}</strong>
                  </Link>
                  <p>{profile.headline}</p>
                  <Action
                    className="outline small"
                    disabled={exists}
                    onClick={() =>
                      write("connections", "insert", {
                        requester: userId,
                        recipient: profile.id,
                        status: "pending",
                      })
                    }
                  >
                    <Plus size={15} />
                    {exists ? "Requested" : "Connect"}
                  </Action>
                </div>
              </div>
            );
          })}
        <Link className="text-link" href="/network">
          View all recommendations
        </Link>
      </section>
      <section className="card padded">
        <h3>
          <BriefcaseBusiness size={18} /> Opportunities for you
        </h3>
        {data.jobs.slice(0, 2).map((job) => (
          <Link
            key={job.id}
            className="mini-job"
            href={`/jobs?q=${encodeURIComponent(job.title)}`}
          >
            <strong>{job.title}</strong>
            <span>
              {job.city} · {job.job_type}
            </span>
            <b>{money(job.salary_min)} / month</b>
          </Link>
        ))}
      </section>
      <section className="card padded">
        <h3>
          <TrendingUp size={18} /> Explore skills
        </h3>
        <div className="chips">
          {["Solar installation", "Electrical", "Plumbing", "HVAC"].map((s) => (
            <Link
              key={s}
              href={`/workers?q=${encodeURIComponent(s)}`}
              className="pill"
            >
              #{s.replaceAll(" ", "")}
            </Link>
          ))}
        </div>
      </section>
      <section className="card community-card">
        <div className="eyebrow">BUILT FOR YOUR CRAFT</div>
        <h2>Good work opens doors.</h2>
        <p>
          Show your skills. Meet your next team. Find your next opportunity.
        </p>
        <Link href="/profile/edit" className="button primary">
          Build your profile
        </Link>
      </section>
    </aside>
  );
}
function Feed({ saved }: { saved: boolean }) {
  const { data, userId } = useWorkSays();
  const [limit, setLimit] = useState(10);
  const posts = saved
    ? data.posts.filter((p) =>
        data.saved_posts.some(
          (s) => s.post_id === p.id && s.user_id === userId,
        ),
      )
    : data.posts;
  return (
    <>
      {!posts.length && (
        <div className="card">
          <Empty
            title={saved ? "No saved posts yet" : "Start the conversation"}
          >
            {saved
              ? "Use Save on a post to find it here."
              : "Share a recent project or introduce your skills to the community."}
          </Empty>
        </div>
      )}
      {posts.slice(0, limit).map((post, i) => (
        <PostCard key={post.id} post={post} index={i} />
      ))}
      {posts.length > limit && (
        <button
          className="outline full"
          onClick={() => setLimit((n) => n + 10)}
        >
          Show more posts
        </button>
      )}
    </>
  );
}
function PostCard({ post, index }: { post: Post; index: number }) {
  const { data, userId, write, demo, refresh } = useWorkSays();
  const router = useRouter();
  const [comments, setComments] = useState(false),
    [comment, setComment] = useState(""),
    [report, setReport] = useState(false);
  const author = data.profiles.find((p) => p.id === post.author_id),
    likes = data.reactions.filter((r) => r.post_id === post.id),
    liked = likes.some((r) => r.user_id === userId),
    saved = data.saved_posts.some(
      (s) => s.post_id === post.id && s.user_id === userId,
    ),
    replies = data.comments.filter((c) => c.post_id === post.id);
  return (
    <article className="card post">
      <div className="post-heading">
        <Avatar profile={author} />
        <div className="post-author">
          <Link href={`/profile/${post.author_id}`}>
            <strong>{author?.display_name ?? "WorkSays member"}</strong>
          </Link>
          <p>{author?.headline}</p>
          <small>
            {new Intl.DateTimeFormat("en-IN", {
              month: "short",
              day: "numeric",
            }).format(new Date(post.created_at))}{" "}
            ·{" "}
            {post.visibility === "connections"
              ? "Connections"
              : post.visibility === "everyone"
                ? "Anyone"
                : "Members only"}
          </small>
        </div>
        <Action
          className={`icon-button ${saved ? "selected" : ""}`}
          title={saved ? "Unsave post" : "Save post"}
          onClick={() =>
            write(
              "saved_posts",
              saved ? "delete" : "insert",
              { post_id: post.id, user_id: userId },
              { post_id: post.id, user_id: userId },
            )
          }
        >
          <Bookmark size={19} />
        </Action>
      </div>
      <p className="post-body">{post.body}</p>
      <MemberPostMedia post={post} />
      {demo && post.id.endsWith("000000000200") && (
        <div className="before-after">
          <figure>
            <img
              src={media[5]}
              alt="Original plumbing before renovation"
              loading="lazy"
            />
            <figcaption>BEFORE</figcaption>
          </figure>
          <figure>
            <img
              src={media[6]}
              alt="Neatly installed copper plumbing after renovation"
              loading="lazy"
            />
            <figcaption className="after">AFTER</figcaption>
          </figure>
        </div>
      )}
      <div className="post-stats">
        <span>
          <ThumbsUp size={13} />
          {likes.length} {likes.length === 1 ? "reaction" : "reactions"}
        </span>
        <button className="text-button" onClick={() => setComments(!comments)}>
          {replies.length} comments
        </button>
      </div>
      <div className="post-actions">
        <Action
          className={liked ? "selected" : ""}
          onClick={() =>
            write(
              "reactions",
              liked ? "delete" : "insert",
              { post_id: post.id, user_id: userId },
              { post_id: post.id, user_id: userId },
            )
          }
        >
          <ThumbsUp size={18} />
          {liked ? "Liked" : "Like"}
        </Action>
        <button onClick={() => setComments(!comments)} aria-expanded={comments}>
          <MessageSquare size={18} />
          Comment
        </button>
        {post.author_id !== userId && (
          <Action
            onClick={async () => {
              if (demo) {
                router.push("/messages");
                return;
              }
              const result = await supabase().rpc("start_conversation", {
                other_user: post.author_id,
              });
              if (result.error) throw result.error;
              await refresh();
              router.push(`/messages?conversation=${result.data}`);
            }}
          >
            Contact
          </Action>
        )}
        <Action
          onClick={async () => {
            await navigator.clipboard.writeText(
              `${window.location.origin}/?post=${post.id}`,
            );
          }}
        >
          {" "}
          <Send size={18} />
          Copy link
        </Action>
        <button
          onClick={() => setReport(!report)}
          title="Report post"
          aria-label="Report post"
        >
          <Flag size={17} />
        </button>
        {post.author_id === userId && (
          <Action onClick={() => write("posts", "delete", {}, { id: post.id })}>
            Delete
          </Action>
        )}
      </div>
      {comments && (
        <div className="comments">
          <div className="comment-input">
            <input
              aria-label="Comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Add to the conversation…"
              maxLength={2000}
            />
            <Action
              className="primary small"
              disabled={!comment.trim()}
              onClick={async () => {
                await write("comments", "insert", {
                  post_id: post.id,
                  author_id: userId,
                  body: comment.trim(),
                });
                setComment("");
              }}
            >
              Send
            </Action>
          </div>
          {replies.map((c) => (
            <div className="comment" key={c.id}>
              <Avatar
                profile={data.profiles.find((p) => p.id === c.author_id)}
              />
              <div>
                <strong>
                  {data.profiles.find((p) => p.id === c.author_id)
                    ?.display_name ?? "Member"}
                </strong>
                <p>{c.body}</p>
              </div>
            </div>
          ))}
        </div>
      )}
      {report && (
        <div className="padded">
          <Form
            submit="Submit report"
            onSubmit={async (f) => {
              const reason = text(f, "reason");
              if (reason.length < 10)
                throw new Error(
                  "Please give at least 10 characters of detail.",
                );
              await write("reports", "insert", {
                reporter_id: userId,
                target_type: "post",
                target_id: post.id,
                reason,
                status: "open",
              });
              setReport(false);
            }}
          >
            <Field
              label="Why are you reporting this post?"
              name="reason"
              type="textarea"
              required
            />
          </Form>
        </div>
      )}
    </article>
  );
}
function Notifications() {
  const { data, write } = useWorkSays();
  return (
    <section className="narrow">
      <div className="section-heading">
        <div>
          <div className="eyebrow">STAY CONNECTED</div>
          <h1>Notifications</h1>
        </div>
      </div>
      <div className="card">
        {!data.notifications.length ? (
          <Empty title="You’re all caught up">
            New connection requests, messages and opportunities will appear
            here.
          </Empty>
        ) : (
          data.notifications.map((n) => (
            <div
              className={`notification-row ${n.read_at ? "" : "unread"}`}
              key={n.id}
            >
              <span className="notification-icon">
                <Bell size={22} />
              </span>
              <div>
                <Link href={n.href}>
                  <strong>{n.title}</strong>
                </Link>
                <p>{n.body}</p>
              </div>
              {!n.read_at && (
                <Action
                  className="outline small"
                  onClick={() =>
                    write(
                      "notifications",
                      "update",
                      { read_at: new Date().toISOString() },
                      { id: n.id },
                    )
                  }
                >
                  Mark read
                </Action>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
function Legal() {
  return (
    <section className="narrow card padded">
      <div className="eyebrow">DRAFT — NOT APPROVED FOR LAUNCH</div>
      <h1>Privacy, terms & community safety</h1>
      <p>
        WorkSays is under development. The operating entity, privacy contact,
        retention periods, regional rights, service terms and
        cancellation/refund rules must be reviewed before public beta.
      </p>
      <h2>Community guidelines</h2>
      <p>
        Represent your skills honestly, respect other members, post only work
        you have permission to share, and report unsafe or fraudulent activity.
        Never send identity documents or payment credentials in public posts.
      </p>
      <h2>Privacy design</h2>
      <p>
        Verification documents belong in private storage. Private conversations
        are limited to their members. The platform does not display precise
        private worker locations.
      </p>
      <Link href="/support" className="button outline">
        Contact support
      </Link>
    </section>
  );
}

