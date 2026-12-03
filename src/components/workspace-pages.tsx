"use client";
import {rateLabel} from "../../packages/core/phase1";
import {MemberPostMedia} from "./member-composer";
import { OfficialFeed } from "./official-community";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BriefcaseBusiness,
  MapPin,
  Search,
  Plus,
  Bookmark,
  MessageSquare,
  ShieldCheck,
  CheckCircle2,
  Wrench,
  Globe,
  LogOut,
  LockKeyhole,
  Download,
  Send,
} from "lucide-react";
import { useWorkSays } from "./platform-provider";
import { Action, Avatar, Empty, Field, Form, money, text } from "./ui";
import {
  profileInput,
  jobInput,
  validateUpload,
  bookingTransitions,
} from "@/lib/validation";
import { supabase } from "@/lib/supabase";
import { languages, rtlLanguages } from "@/lib/i18n";
import type { Job, Profile, Data } from "@/lib/demo";
import media from "@/lib/design-media.json";

function useSearch() {
  const [search, setSearch] = useState("");
  useEffect(
    () => setSearch(new URLSearchParams(window.location.search).get("q") ?? ""),
    [],
  );
  return [search, setSearch] as const;
}
function PageHeading({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p className="muted">{description}</p>
      </div>
      {children}
    </div>
  );
}
export function Jobs({ create = false }: { create?: boolean }) {
  const { data, me, userId, write } = useWorkSays(),
    router = useRouter();
  const [search, setSearch] = useSearch(),
    [city, setCity] = useState(""),
    [type, setType] = useState(""),
    [selected, setSelected] = useState<Job | null>(null),
    [savedOnly, setSavedOnly] = useState(false),
    [limit, setLimit] = useState(12);
  if (create)
    return (
      <section className="narrow card padded">
        <PageHeading
          eyebrow="BUILD YOUR TEAM"
          title="Post a trade opportunity"
          description="Clear requirements help the right people find your job."
        />
        {me?.account_type !== "employer" ? (
          <Empty title="Employer profile required">
            Choose Employer in your profile to publish job opportunities.
          </Empty>
        ) : (
          <Form
            submit="Publish job"
            onSubmit={async (f) => {
              const job = jobInput.parse({
                title: text(f, "title"),
                company_name: text(f, "company_name"),
                city: text(f, "city"),
                description: text(f, "description"),
                salary_min: Number(f.get("salary_min")),
                salary_max: Number(f.get("salary_max")),
                job_type: text(f, "job_type"),
              });
              await write("jobs", "insert", {
                ...job,
                employer_id: userId,
                status: "open",
              });
              router.push("/employer");
            }}
          >
            <Field name="title" label="Job title" required />
            <div className="form-grid">
              <Field name="company_name" label="Company name" required />
              <Field name="city" label="City" required />
            </div>
            <Field name="job_type" label="Employment type">
              <select name="job_type">
                {[
                  "Full-time",
                  "Part-time",
                  "Contract",
                  "Daily wage",
                  "Apprenticeship",
                ].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </Field>
            <div className="form-grid">
              <Field
                name="salary_min"
                label="Minimum pay (INR)"
                type="number"
                min={0}
                required
              />
              <Field
                name="salary_max"
                label="Maximum pay (INR)"
                type="number"
                min={0}
                required
              />
            </div>
            <Field
              name="description"
              label="Job description and requirements"
              type="textarea"
              required
              max={6000}
            />
          </Form>
        )}
      </section>
    );
  const jobs = data.jobs.filter(
    (j) =>
      j.status === "open" &&
      `${j.title} ${j.company_name} ${j.description}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      j.city.toLowerCase().includes(city.toLowerCase()) &&
      (!type || j.job_type === type) &&
      (!savedOnly ||
        data.saved_jobs.some((s) => s.job_id === j.id && s.user_id === userId)),
  );
  return (
    <>
      <section className="card padded">
        <PageHeading
          eyebrow="YOUR NEXT CHAPTER"
          title="Find skilled trades & projects"
          description="Discover work that values your skills and experience."
        >
          <Link
            href={
              me?.account_type === "employer" ? "/jobs/new" : "/profile/edit"
            }
            className="button primary"
          >
            <Plus size={18} />
            Post a job
          </Link>
        </PageHeading>
        <div className="search-grid">
          <label className="search-field">
            <Search size={18} />
            <input
              aria-label="Search jobs"
              placeholder="Skill, title, or keyword…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <label className="search-field">
            <MapPin size={18} />
            <input
              aria-label="Job location"
              placeholder="City or location"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </label>
          <select
            aria-label="Employment type"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="">All work types</option>
            {[
              "Full-time",
              "Part-time",
              "Contract",
              "Daily wage",
              "Apprenticeship",
            ].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        <div className="filter-row">
          <button
            className={`pill ${savedOnly ? "active" : ""}`}
            onClick={() => setSavedOnly(!savedOnly)}
          >
            <Bookmark size={14} />
            Saved jobs
          </button>
          <span>{jobs.length} opportunities</span>
        </div>
      </section>
      <div className="jobs-layout">
        <div className="stack">
          {jobs.slice(0, limit).map((job) => (
            <article className="card job-card" key={job.id}>
              <div className="row">
                <div className="company-icon">
                  <BriefcaseBusiness size={24} />
                </div>
                <div className="grow">
                  <h2>
                    <button
                      className="title-button"
                      onClick={() => setSelected(job)}
                    >
                      {job.title}
                    </button>
                  </h2>
                  <p>{job.company_name}</p>
                </div>
                <Action
                  className="icon-button"
                  title="Save job"
                  onClick={() => {
                    const saved = data.saved_jobs.some(
                      (s) => s.job_id === job.id && s.user_id === userId,
                    );
                    return write(
                      "saved_jobs",
                      saved ? "delete" : "insert",
                      { job_id: job.id, user_id: userId },
                      { job_id: job.id, user_id: userId },
                    );
                  }}
                >
                  <Bookmark
                    size={19}
                    fill={
                      data.saved_jobs.some((s) => s.job_id === job.id)
                        ? "currentColor"
                        : "none"
                    }
                  />
                </Action>
              </div>
              <div className="job-meta">
                <span>
                  <MapPin size={15} />
                  {job.city}
                </span>
                <span>
                  <BriefcaseBusiness size={15} />
                  {job.job_type}
                </span>
              </div>
              <p className="job-description">{job.description}</p>
              <div className="row between">
                <strong className="pay">
                  {money(job.salary_min)} – {money(job.salary_max)}
                  <small>
                    {" "}
                    / {job.job_type === "Daily wage" ? "day" : "month"}
                  </small>
                </strong>
                <button className="outline" onClick={() => setSelected(job)}>
                  View job
                </button>
              </div>
            </article>
          ))}
          {!jobs.length && (
            <div className="card">
              <Empty title="No matching opportunities">
                Try another skill or city, or clear your filters.
              </Empty>
            </div>
          )}
          {jobs.length > limit && (
            <button className="outline" onClick={() => setLimit((n) => n + 12)}>
              Load more jobs
            </button>
          )}
        </div>
        <aside className="card padded job-detail">
          {selected ? (
            <>
              <span className="pill">{selected.job_type}</span>
              <h2>{selected.title}</h2>
              <p>
                {selected.company_name} · {selected.city}
              </p>
              <h3>About the role</h3>
              <p className="preserve-lines">{selected.description}</p>
              <p className="pay">
                {money(selected.salary_min)} – {money(selected.salary_max)}
              </p>
              {data.applications.some(
                (a) => a.job_id === selected.id && a.applicant_id === userId,
              ) ? (
                <p className="success-text">
                  Application submitted. Track it below.
                </p>
              ) : selected.employer_id === userId ? (
                <Link className="button outline" href="/employer">
                  Manage this job
                </Link>
              ) : (
                <Form
                  submit="Apply for this job"
                  onSubmit={async (f) => {
                    await write("applications", "insert", {
                      job_id: selected.id,
                      applicant_id: userId,
                      cover_note: text(f, "cover_note"),
                      status: "applied",
                    });
                  }}
                >
                  <Field
                    label="Introduce yourself"
                    name="cover_note"
                    type="textarea"
                    max={3000}
                  />
                </Form>
              )}
            </>
          ) : (
            <>
              <div className="eyebrow">YOUR SKILLS, YOUR FUTURE</div>
              <h2>Find your next opportunity.</h2>
              <p>Select a job to read the details and send your application.</p>
              <Link href="/profile/edit" className="text-link">
                Keep your profile up to date
              </Link>
            </>
          )}
          <hr />
          <h3>My applications</h3>
          {data.applications.filter((a) => a.applicant_id === userId).length ? (
            data.applications
              .filter((a) => a.applicant_id === userId)
              .map((a) => (
                <div key={a.id} className="list-row">
                  <span>
                    {data.jobs.find((j) => j.id === a.job_id)?.title ??
                      "Job application"}
                  </span>
                  <span className="pill">{a.status}</span>
                  {!["hired", "rejected", "withdrawn"].includes(a.status) && (
                    <Action
                      className="text-button"
                      onClick={() =>
                        write(
                          "applications",
                          "update",
                          { status: "withdrawn" },
                          { id: a.id },
                        )
                      }
                    >
                      Withdraw
                    </Action>
                  )}
                </div>
              ))
          ) : (
            <p className="muted">Your applications will appear here.</p>
          )}
        </aside>
      </div>
    </>
  );
}
export function Network({ discover = false }: { discover?: boolean }) {
  const { data, userId, write } = useWorkSays();
  const [search, setSearch] = useSearch(),
    [city, setCity] = useState(""),
    [available, setAvailable] = useState(false);
  const profiles = data.profiles.filter(
    (p) =>
      p.id !== userId &&
      (!discover || p.account_type === "worker") &&
      `${p.display_name} ${p.skills.join(" ")} ${p.headline}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      p.city.toLowerCase().includes(city.toLowerCase()) &&
      (!available || p.available),
  );
  useEffect(()=>setCity(new URLSearchParams(window.location.search).get("area")??""),[]);
  const pending = data.connections.filter(
    (c) => c.recipient === userId && c.status === "pending",
  );
  return (
    <>
      <PageHeading
        eyebrow="GROW TOGETHER"
        title={
          discover
            ? "Find skilled professionals"
            : "Your trade. Your community."
        }
        description="Connect with people who understand your craft."
      />
      {!discover && (
        <section className="card padded">
          <h2>
            Pending invitations <span className="pill">{pending.length}</span>
          </h2>
          {pending.length ? (
            pending.map((c) => {
              const profile = data.profiles.find((p) => p.id === c.requester);
              return (
                <div className="invitation" key={c.id}>
                  <Avatar profile={profile} />
                  <div className="grow">
                    <strong>{profile?.display_name}</strong>
                    <p>{profile?.headline}</p>
                  </div>
                  <Action
                    className="outline"
                    onClick={() =>
                      write(
                        "connections",
                        "update",
                        { status: "rejected" },
                        { id: c.id },
                      )
                    }
                  >
                    Ignore
                  </Action>
                  <Action
                    className="primary"
                    onClick={() =>
                      write(
                        "connections",
                        "update",
                        { status: "accepted" },
                        { id: c.id },
                      )
                    }
                  >
                    Accept
                  </Action>
                </div>
              );
            })
          ) : (
            <p className="muted">You have no pending invitations.</p>
          )}
        </section>
      )}
      <section className="card padded search-grid">
        <label className="search-field">
          <Search size={18} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search skills or people"
            aria-label="Search professionals"
          />
        </label>
        <label className="search-field">
          <MapPin size={18} />
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City"
            aria-label="Professional location"
          />
        </label>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={available}
            onChange={(e) => setAvailable(e.target.checked)}
          />
          Available for work
        </label>
      </section>
      <div className="people-grid">
        {profiles.slice(0, 30).map((profile) => {
          const c = data.connections.find(
            (c) =>
              [c.requester, c.recipient].includes(userId!) &&
              [c.requester, c.recipient].includes(profile.id),
          );
          return (
            <article className="card person-card" key={profile.id}>
              <div className="person-cover" />
              <Avatar profile={profile} large />
              <h2>
                <Link href={`/profile/${profile.id}`}>
                  {profile.display_name}
                </Link>
              </h2>
              <p>{profile.headline}</p><p>{profile.experience_years != null ? `${profile.experience_years} years experience` : ""}</p><p>{profile.available ? "Available for work" : "Currently unavailable"}</p><p>{rateLabel(profile)}</p>
              <span className="location">
                <MapPin size={14} />
                {profile.city}
              </span>
              <div className="chips">
                {profile.skills.slice(0, 2).map((s) => (
                  <span className="pill" key={s}>
                    {s}
                  </span>
                ))}
              </div>
              {data.posts.filter(post=>post.author_id===profile.id && post.media_path).slice(0,1).map(post=><MemberPostMedia key={post.id} post={post}/>)}
              <Action
                className="outline full"
                onClick={() =>
                  c
                    ? write("connections", "delete", {}, { id: c.id })
                    : write("connections", "insert", {
                        requester: userId,
                        recipient: profile.id,
                        status: "pending",
                      })
                }
              >
                {c ? (
                  c.status === "accepted" ? (
                    "Remove connection"
                  ) : c.requester === userId ? (
                    "Cancel request"
                  ) : (
                    "Remove invitation"
                  )
                ) : (
                  <>
                    <Plus size={16} />
                    Connect
                  </>
                )}
              </Action>
            </article>
          );
        })}
      </div>
      {!profiles.length && (
        <Empty title="No professionals found">
          Try a different skill or city.
        </Empty>
      )}
    </>
  );
}
export function ProfilePage({ route }: { route: string }) {
  const { data, userId, me, write, demo, refresh } = useWorkSays();
  const router = useRouter();
  const id =
      route === "profile" || route === "profile/edit"
        ? userId
        : route.split("/")[1],
    profile = data.profiles.find((p) => p.id === id);
  const [uploadError, setUploadError] = useState("");
  if (!profile)
    return (
      <Empty title="Profile unavailable">
        This member may no longer be available.
      </Empty>
    );
  if (route === "profile/edit")
    return (
      <section className="narrow card padded">
        <PageHeading
          eyebrow="YOUR PROFESSIONAL IDENTITY"
          title="Tell your work story"
          description="Help the right people discover your experience."
        />
        <Form
          onSubmit={async (f) => {
            const value = profileInput.parse({
              display_name: text(f, "display_name"),
              headline: text(f, "headline"),
              city: text(f, "city"),
              about: text(f, "about"),
              skills: text(f, "skills")
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
              account_type: text(f, "account_type"),
              available: f.get("available") === "on",
              daily_rate: Number(f.get("daily_rate")),
              experience_years: text(f,"experience_years")===""?null:Number(f.get("experience_years")),
              rate_amount: text(f,"rate_amount")===""?null:Number(f.get("rate_amount")),
              rate_unit: text(f,"rate_unit"),
            });
            await write("profiles", "update", value, { id: userId });
          }}
        >
          <Field
            label="Full name"
            name="display_name"
            defaultValue={profile.display_name}
            required
            max={80}
          />
          <Field
            label="Professional headline"
            name="headline"
            defaultValue={profile.headline}
            max={160}
          />
          <div className="form-grid">
            <Field label="Account type" name="account_type">
              <select name="account_type" defaultValue={profile.account_type}>
                <option value="worker">Skilled worker</option>
                <option value="employer">Employer / company</option>
                <option value="customer">Customer</option>
              </select>
            </Field>
            <Field
              label="City"
              name="city"
              defaultValue={profile.city}
              max={80}
            />
          </div>
          <Field
            label="About you"
            name="about"
            type="textarea"
            defaultValue={profile.about}
            max={3000}
          />
          <Field
            label="Skills, separated by commas"
            name="skills"
            defaultValue={profile.skills.join(", ")}
            max={1000}
          />
          <Field label="Years of experience (optional)" name="experience_years" type="number" min={0} max={80} defaultValue={profile.experience_years??undefined}/>
          <Field label="Self-reported rate (optional, INR)" name="rate_amount" type="number" min={0} max={1000000} defaultValue={profile.rate_amount??undefined}/>
          <Field label="Rate unit" name="rate_unit"><select name="rate_unit" defaultValue={profile.rate_unit??"day"}><option value="day">Per day</option><option value="job">Per job</option></select></Field>
          <Field
            label="Daily rate (INR)"
            name="daily_rate"
            type="number"
            min={0}
            max={1000000}
            defaultValue={profile.daily_rate}
          />
          <label className="checkbox">
            <input
              name="available"
              type="checkbox"
              defaultChecked={profile.available}
            />
            Available for new work
          </label>
        </Form>
      </section>
    );
  return (
    <div className="profile-layout">
      <div className="stack">
        <section className="card profile-hero">
          <div
            className="profile-cover"
            style={{ backgroundImage: demo ? `url(${media[1]})` : undefined }}
          />
          <div className="padded">
            <Avatar profile={profile} large />
            <div className="row between">
              <div>
                <h1>{profile.display_name}</h1>
                <p>{profile.headline}</p>
                <p className="location">
                  <MapPin size={16} />
                  {profile.city || "Location not added"}
                </p>
              </div>
              {profile.available && (
                <span className="pill green">Open to work</span>
              )}
            </div>
            <p>{profile.experience_years != null ? `${profile.experience_years} years experience` : ""} {rateLabel(profile)}</p>
            <div className="row">
              {id !== userId && <Action className="outline" disabled={data.connections.some(c=>[c.requester,c.recipient].includes(id!)&&[c.requester,c.recipient].includes(userId!))} onClick={()=>write("connections","insert",{requester:userId,recipient:id,status:"pending"})}>Connect</Action>}
              {id === userId ? (
                <Link className="button primary" href="/profile/edit">
                  Edit profile
                </Link>
              ) : (
                <Action
                  className="primary"
                  onClick={async () => {
                    if (demo) {
                      router.push("/messages");
                      return;
                    }
                    const result = await supabase().rpc("start_conversation", {
                      other_user: id,
                    });
                    if (result.error) throw result.error;
                    await refresh();
                    router.push(`/messages?conversation=${result.data}`);
                  }}
                >
                  <MessageSquare size={17} />
                  Message
                </Action>
              )}
              <Action
                className="outline"
                onClick={() =>
                  navigator.clipboard.writeText(
                    `${window.location.origin}/profile/${profile.id}`,
                  )
                }
              >
                Copy profile link
              </Action>
              {id === userId && (
                <button className="outline" onClick={() => window.print()}>
                  <Download size={17} />
                  Print resume
                </button>
              )}
            </div>
            {id === userId && (
              <label className="upload-label">
                Upload profile photo
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={demo}
                  onChange={async (e) => {
                    setUploadError("");
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      validateUpload(file, "photo");
                      const path = `${userId}/${crypto.randomUUID()}.${file.type.split("/")[1]}`;
                      const r = await supabase()
                        .storage.from("worksays-avatars")
                        .upload(path, file);
                      if (r.error) throw r.error;
                      await write(
                        "profiles",
                        "update",
                        { avatar_path: path },
                        { id: userId },
                      );
                    } catch (err) {
                      setUploadError(
                        err instanceof Error ? err.message : "Upload failed.",
                      );
                    }
                  }}
                />
                {demo && (
                  <small>
                    Photo upload becomes available with a connected account.
                  </small>
                )}
              </label>
            )}
            {uploadError && (
              <p role="alert" className="error-text">
                {uploadError}
              </p>
            )}
          </div>
        </section>
        <section className="card padded">
          <OfficialFeed repostedBy={id ?? undefined} />
          <h2>About</h2>
          <p className="preserve-lines">
            {profile.about ||
              "Add a short introduction to your skills and experience."}
          </p>
        </section>
        <section className="card padded">
          <h2>Skills & expertise</h2>
          <div className="chips">
            {profile.skills.map((s) => (
              <span className="skill-chip" key={s}>
                <Wrench size={15} />
                {s}
              </span>
            ))}
          </div>
        </section>
        <section className="card padded">
          <h2>Recent work</h2>{data.posts.filter(post=>post.author_id===id).map(post=><article key={post.id}><MemberPostMedia post={post}/><p>{post.trade_tag} · {post.body}</p></article>)}
          <h2>Work portfolio</h2>
          {data.portfolios
            .filter((p) => p.user_id === id)
            .map((p) => (
              <div key={p.id} className="portfolio-item">
                <div className="company-icon">
                  <Wrench size={25} />
                </div>
                <div>
                  <h3>{p.title}</h3>
                  <p>{p.description}</p>
                </div>
              </div>
            ))}
          {id === userId && (
            <details>
              <summary>Add a project</summary>
              <Form
                submit="Add project"
                onSubmit={async (f) => {
                  if (text(f, "title").length < 4)
                    throw new Error("Use at least 4 characters for the title.");
                  await write("portfolios", "insert", {
                    user_id: userId,
                    title: text(f, "title"),
                    description: text(f, "description"),
                  });
                }}
              >
                <Field name="title" label="Project title" required />
                <Field
                  name="description"
                  label="What you did"
                  type="textarea"
                  required
                />
              </Form>
            </details>
          )}
        </section>
      </div>
      <aside className="stack">
        <section className="card padded">
          <h3>Rates & availability</h3>
          <p className="large-pay">
            {money(profile.daily_rate)}
            <small> / day</small>
          </p>
          <p>
            {profile.available
              ? "Available for new projects"
              : "Currently unavailable"}
          </p>
          <Link className="button outline full" href="/services">
            Explore services
          </Link>
        </section>
        {id === userId && (
          <section className="card padded">
            <h3>
              <ShieldCheck size={20} />
              Verification center
            </h3>
            <p>
              Submit a credential for review. Badges are issued only after
              approval.
            </p>
            <Link href="/verification" className="button primary full">
              Manage verification
            </Link>
          </section>
        )}
        <section className="card padded">
          <h3>Professional connections</h3>
          <p>Build a network around your experience and ambitions.</p>
          <Link href="/network" className="text-link">
            Meet your community
          </Link>
        </section>
      </aside>
    </div>
  );
}
export function Messages() {
  const { data, userId, write, demo } = useWorkSays();
  const [active, setActive] = useState(""),
    [body, setBody] = useState(""),
    [search, setSearch] = useState("");
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get(
      "conversation",
    );
    if (!active) setActive(requested ?? data.conversations[0]?.id ?? "");
  }, [data.conversations, active]);
  const peer = (id: string) =>
    data.profiles.find(
      (p) =>
        p.id ===
        data.conversation_members.find(
          (m) => m.conversation_id === id && m.user_id !== userId,
        )?.user_id,
    );
  const messages = data.messages
    .filter((m) => m.conversation_id === active)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  return (
    <>
      <PageHeading
        eyebrow="KEEP THE CONVERSATION GOING"
        title="Messaging"
        description="Connect directly with your professional community."
      />
      <section className="card messaging">
        <aside className="conversation-list">
          <label className="search-field">
            <Search size={17} />
            <input
              aria-label="Search conversations"
              placeholder="Search conversations"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          {data.conversations
            .filter((c) =>
              (peer(c.id)?.display_name ?? "")
                .toLowerCase()
                .includes(search.toLowerCase()),
            )
            .map((c) => (
              <button
                key={c.id}
                className={`conversation ${active === c.id ? "active" : ""}`}
                onClick={() => setActive(c.id)}
              >
                <Avatar profile={peer(c.id)} />
                <span>
                  <strong>{peer(c.id)?.display_name ?? "Conversation"}</strong>
                  <small>View conversation</small>
                </span>
              </button>
            ))}
          {!data.conversations.length && (
            <Empty title="Start a conversation">
              Visit a professional’s profile and choose Message.
            </Empty>
          )}
        </aside>
        <div className="chat-panel">
          {active ? (
            <>
              <div className="chat-heading">
                <Avatar profile={peer(active)} />
                <div>
                  <strong>
                    {peer(active)?.display_name ?? "Conversation"}
                  </strong>
                  <small>
                    {demo ? "Demo conversation" : "Private conversation"}
                  </small>
                </div>
                <LockKeyhole size={17} />
              </div>
              <div className="chat-messages" aria-live="polite">
                {messages.map((m) => (
                  <div
                    className={`message ${m.sender_id === userId ? "sent" : ""}`}
                    key={m.id}
                  >
                    <p>{m.body}</p>
                    <small>
                      {new Intl.DateTimeFormat("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      }).format(new Date(m.created_at))}
                    </small>
                  </div>
                ))}
              </div>
              <div className="chat-compose">
                <textarea
                  aria-label="Message"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write a message…"
                  maxLength={5000}
                />
                <Action
                  className="primary"
                  disabled={!body.trim()}
                  onClick={async () => {
                    await write("messages", "insert", {
                      conversation_id: active,
                      sender_id: userId,
                      body: body.trim(),
                    });
                    setBody("");
                  }}
                >
                  <Send size={18} />
                  Send
                </Action>
              </div>
            </>
          ) : (
            <Empty title="Your next connection starts here">
              Select a conversation to continue.
            </Empty>
          )}
        </div>
      </section>
    </>
  );
}
export function Services() {
  const { data, userId, me, write } = useWorkSays();
  const [selected, setSelected] = useState(""),
    [search, setSearch] = useSearch();
  return (
    <>
      <PageHeading
        eyebrow="WORK WITH LOCAL TALENT"
        title="Skilled services, direct connections"
        description="Find the right professional and discuss your requirements."
      />
      {me?.account_type === "worker" && (
        <details className="card padded">
          <summary>Offer a service</summary>
          <Form
            submit="Publish service"
            onSubmit={async (f) => {
              if (
                text(f, "title").length < 4 ||
                text(f, "description").length < 10
              )
                throw new Error(
                  "Add a title and at least 10 characters of description.",
                );
              await write("services", "insert", {
                worker_id: userId,
                title: text(f, "title"),
                description: text(f, "description"),
                city: text(f, "city"),
                price: Number(f.get("price")),
              });
            }}
          >
            <Field label="Service title" name="title" required />
            <Field
              label="Description"
              name="description"
              type="textarea"
              required
            />
            <div className="form-grid">
              <Field label="City" name="city" defaultValue={me.city} required />
              <Field
                label="Starting price (INR)"
                name="price"
                type="number"
                min={0}
                required
              />
            </div>
          </Form>
        </details>
      )}
      <label className="search-field standalone-search">
        <Search size={18} />
        <input
          aria-label="Search services"
          placeholder="Search services or city"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <div className="service-grid">
        {data.services
          .filter((s) =>
            `${s.title} ${s.city}`.toLowerCase().includes(search.toLowerCase()),
          )
          .map((s) => (
            <article className="card padded" key={s.id}>
              <span className="service-icon">
                <Wrench size={28} />
              </span>
              <h2>{s.title}</h2>
              <p>{s.description}</p>
              <p className="location">
                <MapPin size={16} />
                {s.city}
              </p>
              <div className="row between">
                <strong className="pay">From {money(s.price)}</strong>
                <button
                  className="outline"
                  disabled={s.worker_id === userId}
                  onClick={() => setSelected(selected === s.id ? "" : s.id)}
                >
                  {s.worker_id === userId ? "Your service" : "Request booking"}
                </button>
              </div>
              {selected === s.id && (
                <Form
                  submit="Send booking request"
                  onSubmit={async (f) => {
                    if (text(f, "description").length < 10)
                      throw new Error(
                        "Please describe the work in at least 10 characters.",
                      );
                    await write("bookings", "insert", {
                      service_id: s.id,
                      worker_id: s.worker_id,
                      customer_id: userId,
                      description: text(f, "description"),
                      scheduled_date: text(f, "date"),
                      status: "requested",
                    });
                    setSelected("");
                  }}
                >
                  <Field
                    name="description"
                    label="Describe the work"
                    type="textarea"
                    required
                  />
                  <Field
                    name="date"
                    label="Preferred date"
                    type="date"
                    min={new Date().toLocaleDateString("en-CA")}
                    required
                  />
                </Form>
              )}
            </article>
          ))}
      </div>
      {!data.services.length && (
        <Empty title="No services listed yet">
          Workers can add services from their profiles.
        </Empty>
      )}
    </>
  );
}
export function Bookings() {
  const { data, userId, write } = useWorkSays();
  return (
    <section className="narrow">
      <PageHeading
        eyebrow="FROM REQUEST TO HANDOVER"
        title="Your service bookings"
        description="Track requests, confirm work, and keep everyone informed."
      />
      {!data.bookings.length ? (
        <div className="card">
          <Empty title="No bookings yet">
            Find a service and send your first booking request.
          </Empty>
          <Link className="button primary" href="/services">
            Explore services
          </Link>
        </div>
      ) : (
        data.bookings.map((b) => (
          <article className="card padded" key={b.id}>
            <div className="row between">
              <h2>
                {data.services.find((s) => s.id === b.service_id)?.title ??
                  "Service booking"}
              </h2>
              <span className="pill">{b.status.replaceAll("_", " ")}</span>
            </div>
            <p>{b.description}</p>
            <p className="muted">Preferred date: {b.scheduled_date}</p>
            <div className="row">
              {(bookingTransitions[b.status] ?? [])
                .filter(
                  (s) =>
                    s === "cancelled" ||
                    s === "disputed" ||
                    (s === "completed"
                      ? b.customer_id === userId
                      : b.worker_id === userId),
                )
                .map((s) => (
                  <Action
                    key={s}
                    className="outline"
                    onClick={() =>
                      write("bookings", "update", { status: s }, { id: b.id })
                    }
                  >
                    {
                      (
                        {
                          accepted: "Accept request",
                          in_progress: "Start work",
                          completed: "Confirm completion",
                          cancelled: "Cancel booking",
                          disputed: "Raise dispute",
                        } as Record<string, string>
                      )[s]
                    }
                  </Action>
                ))}
            </div>
          </article>
        ))
      )}
    </section>
  );
}
export function SettingsPage() {
  const { me, userId, demo, write, data } = useWorkSays();
  const [language, setLanguage] = useState("en"),
    [theme, setTheme] = useState("light"),
    [saved, setSaved] = useState("");
  useEffect(() => {
    setLanguage(
      localStorage.getItem("worksays-language") ?? me?.language ?? "en",
    );
    setTheme(localStorage.getItem("worksays-theme") ?? "light");
  }, [me]);
  return (
    <section className="narrow stack">
      <PageHeading
        eyebrow="MAKE IT YOURS"
        title="WorkSays settings"
        description="Your preferences, privacy and account."
      />
      <section className="card padded">
        <h2>
          <Globe size={22} />
          Language & regional preferences
        </h2>
        <p>
          English is the complete interface. Hindi, Marathi and Urdu navigation
          are available as initial previews. Other languages currently fall back
          to English.
        </p>
        <label className="field">
          Preferred language
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            {languages.map(([code, label]) => (
              <option value={code} key={code}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <Action
          className="primary"
          onClick={async () => {
            await write("profiles", "update", { language }, { id: userId });
            localStorage.setItem("worksays-language", language);
            document.documentElement.lang = language;
            document.documentElement.dir = rtlLanguages.includes(language)
              ? "rtl"
              : "ltr";
            window.dispatchEvent(new Event("worksays-language"));
            setSaved("Language preference saved.");
          }}
        >
          Save language
        </Action>
        {saved && (
          <p role="status" className="success-text">
            {saved}
          </p>
        )}
      </section>
      <section className="card padded">
        <h2>Appearance</h2>
        <label className="field">
          Color theme
          <select
            value={theme}
            onChange={(e) => {
              const value = e.target.value;
              setTheme(value);
              localStorage.setItem("worksays-theme", value);
              document.documentElement.dataset.theme = value;
            }}
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
      </section>
      <section className="card padded">
        <h2>Account & security</h2>
        <p>
          {demo
            ? "You are using a fictional demo account."
            : "Your account is secured through WorkSays authentication."}
        </p>
        <div className="row">
          <Link href="/reset-password" className="button outline">
            Reset password
          </Link>
          <Action
            className="outline"
            disabled={demo}
            onClick={async () => {
              const { error } = await supabase().auth.signOut();
              if (error) throw error;
              window.location.assign("/login");
            }}
          >
            <LogOut size={17} />
            Sign out
          </Action>
        </div>
        <p>
          For account deletion or a complete personal-data export, create a
          support request. Automated deletion and export are not available yet.
        </p>
        <Link href="/support" className="text-link">
          Contact support
        </Link>
      </section>
    </section>
  );
}
export function VerificationPage() {
  const { data, userId, demo, write } = useWorkSays();
  return (
    <section className="narrow stack">
      <PageHeading
        eyebrow="BUILD TRUST THROUGH EVIDENCE"
        title="Verification center"
        description="Credentials are reviewed before any verification status is granted."
      />
      <section className="card padded">
        <div className="notice">
          <LockKeyhole size={20} />
          Documents are private. Only you and authorized reviewers may access
          them.
        </div>
        {demo ? (
          <Empty title="Document upload requires a connected account">
            Never upload real identity documents into the demo.
          </Empty>
        ) : (
          <Form
            submit="Submit for review"
            onSubmit={async (f) => {
              const file = f.get("document");
              if (!(file instanceof File) || !file.size)
                throw new Error("Choose a document.");
              validateUpload(file, "document");
              const path = `${userId}/${crypto.randomUUID()}.${file.type === "application/pdf" ? "pdf" : file.type.split("/")[1]}`;
              const result = await supabase()
                .storage.from("worksays-verification")
                .upload(path, file);
              if (result.error) throw result.error;
              await write("verification_requests", "insert", {
                user_id: userId,
                document_path: path,
                kind: text(f, "kind"),
                status: "pending",
                review_note: "",
              });
            }}
          >
            <Field label="Credential type" name="kind">
              <select name="kind">
                <option value="skill">Skill certificate</option>
                <option value="license">Professional license</option>
                <option value="company">Company registration</option>
                <option value="identity">Identity document</option>
              </select>
            </Field>
            <label className="field">
              Document · PDF, JPEG or PNG · maximum 10 MB
              <input
                type="file"
                name="document"
                accept="application/pdf,image/jpeg,image/png"
                required
              />
            </label>
          </Form>
        )}
      </section>
      <section className="card padded">
        <h2>Your submissions</h2>
        {data.verification_requests
          .filter((v) => v.user_id === userId)
          .map((v) => (
            <div className="list-row" key={v.id}>
              <strong>{v.kind}</strong>
              <span className="pill">{v.status}</span>
              <p>{v.review_note}</p>
            </div>
          ))}
        {!data.verification_requests.length && (
          <p className="muted">No documents submitted yet.</p>
        )}
      </section>
    </section>
  );
}
export function EmployerPage() {
  const { data, userId, me, write } = useWorkSays();
  const jobs = data.jobs.filter((j) => j.employer_id === userId),
    applications = data.applications.filter((a) =>
      jobs.some((j) => j.id === a.job_id),
    );
  if (me?.account_type !== "employer")
    return (
      <section className="narrow card padded">
        <Empty title="Build your hiring workspace">
          Choose Employer / company in your profile to publish jobs and manage
          applications.
        </Empty>
        <Link href="/profile/edit" className="button primary">
          Update account type
        </Link>
      </section>
    );
  const transitions: Record<string, string[]> = {
    applied: ["shortlisted", "rejected"],
    shortlisted: ["interview", "rejected"],
    interview: ["offered", "rejected"],
    offered: ["hired", "rejected"],
  };
  return (
    <>
      <PageHeading
        eyebrow="YOUR RECRUITMENT WORKSPACE"
        title="Build a team you can trust"
        description="Manage opportunities and move candidates through your hiring process."
      >
        <Link href="/jobs/new" className="button primary">
          <Plus size={18} />
          Post a job
        </Link>
      </PageHeading>
      <div className="metric-grid">
        <div className="card padded">
          <span>Open jobs</span>
          <strong>{jobs.filter((j) => j.status === "open").length}</strong>
        </div>
        <div className="card padded">
          <span>Applications</span>
          <strong>{applications.length}</strong>
        </div>
        <div className="card padded">
          <span>Hired</span>
          <strong>
            {applications.filter((a) => a.status === "hired").length}
          </strong>
        </div>
      </div>
      <section className="card padded">
        <h2>Your job listings</h2>
        {!jobs.length && (
          <Empty title="Publish your first opportunity">
            Clear job details help candidates understand the role.
          </Empty>
        )}
        {jobs.map((j) => (
          <div className="list-row" key={j.id}>
            <strong>{j.title}</strong>
            <span className="pill">{j.status}</span>
            <Action
              className="outline small"
              onClick={() =>
                write(
                  "jobs",
                  "update",
                  { status: j.status === "open" ? "paused" : "open" },
                  { id: j.id },
                )
              }
            >
              {j.status === "open" ? "Pause" : "Reopen"}
            </Action>
            <Action
              className="outline small"
              disabled={j.status === "closed"}
              onClick={() =>
                write("jobs", "update", { status: "closed" }, { id: j.id })
              }
            >
              Close
            </Action>
          </div>
        ))}
      </section>
      <section className="card padded">
        <h2>Candidate pipeline</h2>
        {applications.map((a) => (
          <div className="candidate-row" key={a.id}>
            <Avatar
              profile={data.profiles.find((p) => p.id === a.applicant_id)}
            />
            <div className="grow">
              <Link href={`/profile/${a.applicant_id}`}>
                <strong>
                  {data.profiles.find((p) => p.id === a.applicant_id)
                    ?.display_name ?? "Applicant"}
                </strong>
              </Link>
              <p>{jobs.find((j) => j.id === a.job_id)?.title}</p>
              <p>{a.cover_note}</p>
            </div>
            <span className="pill">{a.status}</span>
            {(transitions[a.status] ?? []).map((status) => (
              <Action
                key={status}
                className="outline small"
                onClick={() =>
                  write("applications", "update", { status }, { id: a.id })
                }
              >
                {status}
              </Action>
            ))}
          </div>
        ))}
        {!applications.length && (
          <p className="muted">Applications to your jobs will appear here.</p>
        )}
      </section>
    </>
  );
}
export function AdminPage() {
  const { admin, demo, data, write } = useWorkSays();
  if (!admin)
    return (
      <section className="narrow card padded">
        <Empty title="Administrator access required">
          {demo
            ? "The demo does not grant admin permissions."
            : "This account does not have an administrator role."}{" "}
          Admin access is assigned by the project owner through a private
          server-controlled role table.
        </Empty>
      </section>
    );
  return (
    <>
      <PageHeading
        eyebrow="AUTHORIZED ADMINISTRATION"
        title="Platform control center"
        description="Review credentials and reports. Every review is recorded in the audit log."
      />
      <section className="card padded">
        <h2>Verification queue</h2>
        {data.verification_requests
          .filter((v) => v.status === "pending")
          .map((v) => (
            <div className="stack review-item" key={v.id}>
              <strong>
                {data.profiles.find((p) => p.id === v.user_id)?.display_name} ·{" "}
                {v.kind}
              </strong>
              <Action
                className="outline"
                onClick={async () => {
                  const r = await supabase()
                    .storage.from("worksays-verification")
                    .createSignedUrl(v.document_path, 60);
                  if (r.error) throw r.error;
                  window.open(
                    r.data.signedUrl,
                    "_blank",
                    "noopener,noreferrer",
                  );
                }}
              >
                View private document
              </Action>
              <Form
                submit="Record review"
                onSubmit={async (f) => {
                  if (text(f, "note").length < 10)
                    throw new Error(
                      "Describe the basis of the review in at least 10 characters.",
                    );
                  await write(
                    "verification_requests",
                    "update",
                    { status: text(f, "status"), review_note: text(f, "note") },
                    { id: v.id },
                  );
                }}
              >
                <Field name="status" label="Decision">
                  <select name="status">
                    <option value="approved">
                      Approve after verifying evidence
                    </option>
                    <option value="rejected">Reject</option>
                  </select>
                </Field>
                <Field
                  name="note"
                  label="Review note"
                  type="textarea"
                  required
                />
              </Form>
            </div>
          ))}
      </section>
      <section className="card padded">
        <h2>Reported content</h2>
        {data.reports.map((r) => (
          <div key={r.id} className="list-row">
            <span>
              {r.target_type}: {r.reason}
            </span>
            <span className="pill">{r.status}</span>
            <Action
              className="outline small"
              onClick={() =>
                write("reports", "update", { status: "reviewed" }, { id: r.id })
              }
            >
              Mark reviewed
            </Action>
          </div>
        ))}
      </section>
    </>
  );
}
export function SupportPage() {
  const { userId, demo } = useWorkSays();
  const [sent, setSent] = useState(false);
  return (
    <section className="narrow card padded">
      <PageHeading
        eyebrow="WE’RE HERE TO HELP"
        title="Help & support"
        description="Tell us what you need, without including passwords or identity documents."
      />
      {sent ? (
        <Empty
          title={
            demo ? "Demo support request captured" : "Support request submitted"
          }
        >
          {demo
            ? "This request stayed in your browser and was not sent."
            : "Your request has been saved for the support team."}
        </Empty>
      ) : (
        <Form
          submit="Submit support request"
          onSubmit={async (f) => {
            const subject = text(f, "subject"),
              body = text(f, "body");
            if (subject.length < 4 || body.length < 10)
              throw new Error(
                "Add a subject and at least 10 characters of detail.",
              );
            if (!demo) {
              const result = await supabase()
                .from("support_tickets")
                .insert({ user_id: userId, subject, body });
              if (result.error) throw result.error;
            }
            setSent(true);
          }}
        >
          <Field name="subject" label="Subject" required />
          <Field
            name="body"
            label="How can we help?"
            type="textarea"
            required
          />
        </Form>
      )}
    </section>
  );
}

