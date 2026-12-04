"use client";
import "@/styles/member-posts.css";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ImagePlus, Video, X } from "lucide-react";
import { useWorkSays } from "./platform-provider";
import { Action } from "./ui";
import { supabase } from "@/lib/supabase";
import { workValues, trades, validateWorkMedia } from "../../packages/core/phase1";
import { validateMedia } from "@/lib/official";
import type { Post } from "@/lib/demo";

export function MemberComposer() {
  const router = useRouter();
  const { userId, write, demo, me } = useWorkSays();
  const [body, setBody] = useState("");
  const [visibility, setVisibility] = useState("public");
  const [trade, setTrade] = useState(me?.skills[0] ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const photo = useRef<HTMLInputElement>(null),
    video = useRef<HTMLInputElement>(null), record = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  async function choose(selected?: File) {
    setError("");
    setNotice("");
    if (!selected) return;
    try {
      if (selected.size > 50 * 1024 * 1024)
        throw new Error("Choose a file smaller than 50 MB.");
      if (
        ![
          "image/jpeg",
          "image/png",
          "image/webp",
          "video/mp4",
          "video/webm",
          "video/quicktime",
        ].includes(selected.type)
      )
        throw new Error("Choose a JPG, PNG, WebP, MP4 or WebM file.");
      validateWorkMedia(
        new Uint8Array(await selected.slice(0, 64).arrayBuffer()),
        selected.type, selected.size,
      );
      setFile(selected);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Cannot use this file.");
    }
  }
  return (
    <section className="card member-composer" aria-label="Create a post">
      <h2>Create a post</h2>
      <p className="muted">Share a photo, video or update about your work.</p>
      <div className="member-media-buttons">
        <button
          className="outline"
          disabled={busy}
          onClick={() => photo.current?.click()}
        >
          <ImagePlus size={20} /> Photo
        </button>
        <button
          className="outline"
          disabled={busy}
          onClick={() => video.current?.click()}
        >
          <Video size={20} /> Video
        </button>
      </div>
      <button className="outline" type="button" onClick={()=>record.current?.click()}>Record a work video</button>
      <input hidden ref={record} type="file" accept="video/*" capture="environment" aria-label="Record work video" onChange={e=>{void choose(e.target.files?.[0]);e.target.value="";}}/>
      <input
        ref={photo}
        type="file"
        hidden
        aria-label="Choose photo"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          void choose(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        ref={video}
        type="file"
        hidden
        aria-label="Choose video"
        accept="video/mp4,video/webm,video/quicktime"
        onChange={(e) => {
          void choose(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {file && preview && (
        <div className="member-media-preview">
          {file.type.startsWith("video/") ? (
            <video src={preview} controls playsInline />
          ) : (
            <img src={preview} alt="Selected photo preview" />
          )}
          <button
            className="outline"
            disabled={busy}
            onClick={() => setFile(null)}
          >
            <X size={16} /> Remove attachment
          </button>
        </div>
      )}
      <label className="field"><span>Trade</span><input aria-label="Work trade" list="work-trades" value={trade} maxLength={60} onChange={e=>setTrade(e.target.value)}/><datalist id="work-trades">{trades.map(t=><option key={t} value={t}/>)}</datalist></label>
      <label className="field">
        <span>{file ? "Caption (optional)" : "Your update"}</span>
        <textarea
          aria-label="Write a post"
          placeholder={
            file ? "Tell us about this work…" : "What would you like to share?"
          }
          rows={3}
          maxLength={5000}
          value={body}
          disabled={busy}
          onChange={(e) => setBody(e.target.value)}
        />
      </label>
      <div className="member-post-footer">
        <label className="field">
          <span>Who can see this?</span>
          <select
            aria-label="Post visibility"
            value={visibility}
            disabled={busy}
            onChange={(e) => setVisibility(e.target.value)}
          >
            <option value="everyone">Anyone — no login needed</option>
            <option value="public">Members only</option>
            <option value="connections">My connections</option>
          </select>
        </label>
        <Action
          className="primary"
          disabled={busy || !trade.trim() || (!body.trim() && !file)}
          onClick={async () => {
            setBusy(true);
            setError("");
            setNotice("");
            try {
              const value = workValues(body, trade, visibility);
              let path: string | null = null;
              if (file) {
                if (demo)
                  throw new Error(
                    "Photo and video posting requires a signed-in account. You can preview your attachment here.",
                  );
                path = `${userId}/${crypto.randomUUID()}`;
                const upload = await supabase()
                  .storage.from("worksays-posts")
                  .upload(path, file, { contentType: file.type });
                if (upload.error)
                  throw new Error(
                    "Upload failed. Please try again. Photo/video posting may still need activation.",
                  );
              }
              try {
                await write("posts", "insert", {
                  ...value,
                  author_id: userId,
                  ...(path ? { media_path: path, media_type: file!.type } : {}),
                });
              } catch (error) {
                if (path) await supabase().storage.from("worksays-posts").remove([path]);
                throw error;
              }
              setBody("");
              setFile(null);
              setNotice("Your post is published.");
              router.push("/");
            } catch (e) {
              setError(
                e instanceof Error
                  ? e.message
                  : "Could not publish. Please try again.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Posting…" : "Post"}
        </Action>
      </div>
      {file && !body.trim() && (
        <p className="muted">
          A caption is optional. Your trade will describe this work.
        </p>
      )}
      {error && (
        <p role="alert" className="error-text">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="success-text">
          {notice}
        </p>
      )}
    </section>
  );
}

export function MemberPostMedia({ post }: { post: Post }) {
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!post.media_path) return;
    let active = true;
    async function refresh() {
      const result = await supabase()
        .storage.from("worksays-posts")
        .createSignedUrl(post.media_path!, 900);
      if (active) {
        setUrl(result.data?.signedUrl ?? "");
        setFailed(!!result.error);
      }
    }
    void refresh();
    const timer = setInterval(refresh, 720000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [post.media_path]);
  if (!post.media_path) return null;
  if (!url)
    return (
      <p className="muted">
        {failed ? "Media unavailable. Refresh to try again." : "Loading media…"}
      </p>
    );
  return (
    <div className="member-post-media">
      {post.media_type?.startsWith("video/") ? (
        <video src={url} controls playsInline preload="metadata" />
      ) : (
        <img src={url} alt={post.body} loading="lazy" />
      )}
    </div>
  );
}
