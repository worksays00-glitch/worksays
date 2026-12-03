"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { MemberPostMedia } from "./member-composer";
import { OfficialFeed } from "./official-community";
import type { Post } from "@/lib/demo";
type PublicPost = Post & {
  display_name: string;
  headline: string;
  likes: number;
  comments: number;
};
export function PublicExplore() {
  return (
    <Suspense fallback={<p>Loading posts…</p>}>
      <Explore />
    </Suspense>
  );
}
function Explore() {
  const params = useSearchParams();
  const search = (params.get("q") ?? "").slice(0, 100);
  const [posts, setPosts] = useState<PublicPost[]>([]);
  const [offset, setOffset] = useState(0);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    setPosts([]);
    setOffset(0);
  }, [search]);
  useEffect(() => {
    let active = true;
    setBusy(true);
    setError("");
    void (async () => {
      const result = await supabase().rpc("explore_work", {
        page_offset: offset,
        search_text: search,
      });
      if (!active) return;
      if (result.error) {
        setError("Public member posts could not load. Please try again.");
        setBusy(false);
        return;
      }
      const rows = result.data as PublicPost[];
      setPosts((old) =>
        offset === 0
          ? rows
          : [
              ...old,
              ...rows.filter((row) => !old.some((p) => p.id === row.id)),
            ],
      );
      setMore(rows.length === 20);
      setBusy(false);
    })().catch(() => {
      if (active) {
        setBusy(false);
        setError("Could not load posts. Please try again.");
      }
    });
    return () => {
      active = false;
    };
  }, [offset, search, retry]);
  return (
    <section className="social-feed" aria-label="Explore work">
      <div className="card explore-intro">
        <h1>See the work. Meet the skill.</h1>
        <p>Explore photos and videos from workers and professionals.</p>
        <Link className="button primary" href="/login?next=%2Fcreate">
          Share your work
        </Link>
        <p className="muted">
          No login needed to explore. Sign in to post, like, comment or contact
          someone.
        </p>
      </div>
      {error && (
        <div role="alert" className="notice">
          {error}
          <button onClick={() => setRetry(retry + 1)}>Retry</button>
        </div>
      )}
      {posts.map((post) => (
        <article className="card guest-work-post" key={post.id}>
          <header>
            <strong>{post.display_name}</strong>
            <p className="muted">{post.headline}</p>
          </header>
          <p className="preserve-lines">{post.body}</p>
          <MemberPostMedia post={post} />
          <p className="muted">
            {post.likes} likes · {post.comments} comments
          </p>
          <div className="guest-post-actions">
            <Link
              href={` /login?next=${encodeURIComponent("/?post=" + post.id)}`.trim()}
            >
              Like
            </Link>
            <Link
              href={`/login?next=${encodeURIComponent("/?post=" + post.id)}`}
            >
              Comment
            </Link>
            <Link
              href={`/login?next=${encodeURIComponent("/profile/" + post.author_id)}`}
            >
              Contact
            </Link>
          </div>
        </article>
      ))}
      {busy && <p role="status">Loading posts…</p>}
      {!busy && !error && !posts.length && (
        <p className="muted">
          {search
            ? "No public work matches your search."
            : "Member posts shared with everyone will appear here."}
        </p>
      )}
      {more && !error && (
        <button
          className="outline"
          disabled={busy}
          onClick={() => setOffset(offset + 20)}
        >
          Show more posts
        </button>
      )}
      <OfficialFeed search={search} />
    </section>
  );
}

