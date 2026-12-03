"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useWorkSays } from "./platform-provider";
import { Action, Avatar, Field, Form, text } from "./ui";
import { MemberPostMedia } from "./member-composer";
import { supabase } from "@/lib/supabase";
import { validateUpload } from "@/lib/validation";
import { validateMedia } from "@/lib/official";
import type { Profile, Post } from "@/lib/demo";
import "@/styles/worker-profile.css";

export function SimpleProfileEditor({ setup = false }: { setup?: boolean }) {
  const p = useWorkSays();
  const router = useRouter();
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    if (!photo) { setPreview(""); return; }
    const url = URL.createObjectURL(photo); setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);
  if (!p.me) return <p role="status">Loading your profile…</p>;
  const me = p.me;
  return <section className="card worker-editor">
    <h1>{setup ? "Create your work profile" : "Edit your profile"}</h1>
    <p>Your profession and experience. Your work speaks for itself.</p>
    <Link href="/examples" className="text-link">See 3 sample profiles</Link>
    <Form submit={setup ? "Create my profile" : "Save profile"} onSubmit={async f => {
      const name = text(f,"display_name"), profession = text(f,"profession"), city = text(f,"city");
      const years = Number(f.get("experience"));
      if (name.length < 2 || !profession || city.length < 2) throw new Error("Add your name, profession and city.");
      if (f.get("experience") === "" || !Number.isInteger(years) || years < 0 || years > 80) throw new Error("Enter experience from 0 to 80 years. Use 0 if you are starting out.");
      let avatar = me.avatar_path;
      if (photo) {
        if (p.demo) throw new Error("Photo upload needs a live account.");
        const path = `${p.userId}/${crypto.randomUUID()}`;
        const result = await supabase().storage.from("worksays-avatars").upload(path, photo, {contentType:photo.type});
        if (result.error) throw new Error("Photo upload failed. Try again.");
        avatar = path;
      }
      await p.write("profiles","update",{
        display_name:name,headline:profession,city,experience_years:years,
        about:text(f,"about"),public_profile:f.get("public_profile") === "on",
        ...(avatar ? {avatar_path:avatar} : {}),
      },{id:p.userId});
      if (setup && !p.demo) {
        const result = await supabase().auth.updateUser({data:{onboarding_required:false}});
        if (result.error) throw new Error("Profile saved. Please retry to finish setup.");
      }
      await p.refresh(); router.push("/profile");
    }}>
      <label className="field"><span>Photo (optional)</span>
        {preview ? <img className="worker-photo" src={preview} alt="Your photo preview"/> : <Avatar profile={me} large/>}
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={async e => {
          const file=e.target.files?.[0]; e.target.value=""; if(!file) return;
          try { validateUpload(file,"photo"); validateMedia(new Uint8Array(await file.slice(0,64).arrayBuffer()),file.type); setPhoto(file);setError(""); }
          catch(err){ setError(err instanceof Error ? err.message : "Choose another photo."); }
        }}/>
      </label>
      {photo && <button type="button" className="text-button" onClick={()=>setPhoto(null)}>Remove selected photo</button>}
      {error && <p role="alert">{error}</p>}
      <Field label="Your name" name="display_name" required max={80} defaultValue={me.display_name}/>
      <Field label="Your profession" name="profession" required max={160} placeholder="Electrician, plumber, designer…" defaultValue={me.headline || me.skills[0] || ""}/>
      <div className="worker-fields">
        <Field label="Years of experience" name="experience" type="number" required min={0} max={80} defaultValue={me.experience_years ?? undefined} placeholder="0 if you are starting out"/>
        <Field label="City / area" name="city" required max={80} defaultValue={me.city}/>
      </div>
      <details><summary>Add a short introduction (optional)</summary><Field label="About your work" name="about" type="textarea" max={3000} defaultValue={me.about}/></details>
      <label className="checkbox"><input type="checkbox" name="public_profile" defaultChecked={me.public_profile ?? false}/>Allow anyone with my profile link to view it without login</label>
      <p className="muted">This shares your name, photo, profession, experience, city, introduction and public work posts. Phone numbers and private messages are not shared.</p>
    </Form>
  </section>;
}

type SharedProfile = Profile & { posts: Post[] };
export function WorkerProfile({ id }: { id?: string }) {
  const p=useWorkSays(), router=useRouter();
  const target=id || p.userId;
  const own=!!target && target===p.userId;
  const [remote,setRemote]=useState<SharedProfile|null>(null), [loading,setLoading]=useState(false), [error,setError]=useState("");
  const [copied,setCopied]=useState(false);
  const local=p.data.profiles.find(v=>v.id===target);
  useEffect(()=>{
    if(!target || own || p.demo) return;
    let active=true;setLoading(true);setRemote(null);setError("");
    void supabase().rpc("worker_profile",{worker_id:target}).then(({data,error})=>{
      if(!active)return; if(error)setError("Could not load this profile. Please refresh and try again.");else setRemote(data); setLoading(false);
    }); return()=>{active=false;};
  },[target,own,p.demo]);
  const profile=own ? p.me : p.userId && local ? local : remote;
  if(loading && !profile)return <p role="status">Loading profile…</p>;
  if(!profile)return <section className="card worker-editor"><h1>Profile unavailable</h1><p>{error || "This profile is private or its link is no longer available."}</p><Link href="/">Explore WorkSays</Link></section>;
  const posts=p.userId ? p.data.posts.filter(post=>post.author_id===target) : remote?.posts ?? [];
  const shareable=profile.public_profile || (profile === remote && !!remote);
  const shareUrl=()=>`${window.location.origin}/profile/${target}`;
  return <div className="worker-page">
    <section className="card worker-identity">
      <Avatar profile={profile} large/>
      <h1>{profile.display_name}</h1>
      <p className="worker-profession">{profile.headline || profile.skills?.[0] || "Skilled professional"}</p>
      <p>{profile.experience_years != null ? `${profile.experience_years === 0 ? "Starting my career" : `${profile.experience_years} years of experience`} · ` : ""}{profile.city}</p>
      {profile.about && <p className="preserve-lines">{profile.about}</p>}
      <div className="worker-buttons">
        {own ? <Link className="button outline" href="/profile/edit">Edit profile</Link> : <Action className="primary" onClick={async()=>{
          if(!p.userId){router.push(`/login?next=${encodeURIComponent(`/profile/${target}`)}`);return;}
          if(p.demo){router.push("/messages");return;}
          const r=await supabase().rpc("start_conversation",{other_user:target});if(r.error)throw r.error;
          await p.refresh();router.push(`/messages?conversation=${r.data}`);
        }}>Contact</Action>}
        {shareable && <Action className="primary" onClick={async()=>{
          const data={title:`${profile.display_name} — ${profile.headline || "WorkSays"}`,url:shareUrl()};
          if(navigator.share){try{await navigator.share(data);return;}catch(e){if(e instanceof Error && e.name==="AbortError")return;}}
          await navigator.clipboard.writeText(data.url);setCopied(true);
        }}>Share profile</Action>}
      </div>
      {copied && <p role="status">Profile link copied. Paste it in WhatsApp or anywhere you like.</p>}
      {shareable && <Action className="text-button" onClick={async()=>{await navigator.clipboard.writeText(shareUrl());setCopied(true);}}>Copy profile link</Action>}
      {own && !shareable && <p>Want to send your profile to anyone? <Link href="/profile/edit">Enable profile sharing in Edit profile.</Link></p>}
    </section>
    <section className="worker-work">
      <div className="worker-work-heading"><h2>{own ? "My work" : "Work"}</h2>{own && <Link className="button outline" href="/create">Add photo / video</Link>}</div>
      {!posts.length && <p className="card padded">{own ? "Add your first photo or video. Choose Anyone when posting to show it on your shared profile." : "No work shared here yet."}</p>}
      {posts.map(post=><article key={post.id} className="card worker-work-card"><MemberPostMedia post={post}/><p className="preserve-lines">{post.body}</p>{own && post.visibility!=="everyone" && <small>Members-only post — not shown to visitors</small>}</article>)}
    </section>
  </div>;
}

