"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Wrench, Building2, House, Check } from "lucide-react";
import { useWorkSays } from "./platform-provider";
import { supabase } from "@/lib/supabase";
import { validateUpload } from "@/lib/validation";
import { validateMedia } from "@/lib/official";
import "@/styles/onboarding.css";

type Role = "worker" | "employer" | "customer";
const choices = [
  {
    role: "worker" as Role,
    title: "Find work",
    detail: "I am a skilled worker / professional",
    Icon: Wrench,
  },
  {
    role: "employer" as Role,
    title: "Hire workers",
    detail: "I run a company or work as a contractor",
    Icon: Building2,
  },
  {
    role: "customer" as Role,
    title: "Get work done",
    detail: "I need help at my home or shop",
    Icon: House,
  },
];
const trades = [
  "Electrician",
  "Plumber",
  "Carpenter",
  "Welder",
  "Painter",
  "AC technician",
  "Mason",
  "Solar installer",
];

export function GuidedSetup() {
  const p = useWorkSays();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [role, setRole] = useState<Role>(p.me?.account_type ?? "worker");
  const [name, setName] = useState(p.me?.display_name ?? "");
  const [city, setCity] = useState(p.me?.city ?? "");
  const [skills, setSkills] = useState<string[]>(p.me?.skills ?? []);
  const [other, setOther] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const key = `worksays-setup:${p.userId}`;
  useEffect(() => {
    try {
      const draft = JSON.parse(sessionStorage.getItem(key) ?? "null");
      if (draft && choices.some((c) => c.role === draft.role)) {
        setRole(draft.role);
        if (typeof draft.name === "string") setName(draft.name.slice(0, 80));
        if (typeof draft.city === "string") setCity(draft.city.slice(0, 80));
        if (Array.isArray(draft.skills))
          setSkills(
            draft.skills
              .filter((s: unknown) => typeof s === "string")
              .slice(0, 20),
          );
        if (typeof draft.other === "string") setOther(draft.other.slice(0, 60));
        if ([1, 2, 3, 4].includes(draft.step)) setStep(draft.step);
      }
    } catch {
      /* A missing draft never prevents setup. */
    }
    setLoaded(true);
  }, [key]);
  useEffect(() => {
    if (!loaded || done) return;
    try {
      sessionStorage.setItem(
        key,
        JSON.stringify({ step, role, name, city, skills, other }),
      );
    } catch {
      /* Storage is optional. */
    }
  }, [key, loaded, done, step, role, name, city, skills, other]);
  useEffect(() => {
    if (!photo) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);
  const selectedSkills = Array.from(
    new Set([...skills, ...(other.trim() ? [other.trim()] : [])]),
  );
  function next() {
    setError("");
    if (step === 2 && (name.trim().length < 2 || city.trim().length < 2)) {
      setError("Please enter your name and city (at least 2 characters each).");
      return;
    }
    if (step === 3 && role === "worker" && !selectedSkills.length) {
      setError("Choose at least one skill, or type your work below.");
      return;
    }
    setStep(step + 1);
  }
  async function finish() {
    setError("");
    setBusy(true);
    try {
      if (!p.me || !p.userId)
        throw new Error("Your profile is still loading. Please try again.");
      if (
        name.trim().length < 2 ||
        city.trim().length < 2 ||
        (role === "worker" && !selectedSkills.length)
      )
        throw new Error("Go back and add your name, city and skill.");
      if (selectedSkills.length > 20)
        throw new Error("Choose up to 20 skills.");
      let avatar = p.me.avatar_path;
      if (photo) {
        if (p.demo)
          throw new Error(
            "Photo upload needs a live account. Remove the photo to try the demo setup.",
          );
        const path = `${p.userId}/${crypto.randomUUID()}`;
        const upload = await supabase()
          .storage.from("worksays-avatars")
          .upload(path, photo, { contentType: photo.type });
        if (upload.error)
          throw new Error(
            "Profile photo upload failed. Retry or remove the photo to continue.",
          );
        avatar = path;
      }
      await p.write(
        "profiles",
        "update",
        {
          display_name: name.trim(),
          city: city.trim(),
          account_type: role,
          ...(role === "worker" ? { skills: selectedSkills } : {}),
          ...(avatar ? { avatar_path: avatar } : {}),
        },
        { id: p.userId },
      );
      if (!p.demo) {
        const result = await supabase().auth.updateUser({
          data: { onboarding_required: false },
        });
        if (result.error)
          throw new Error(
            "Your profile was saved, but setup could not finish. Please try again.",
          );
      }
      try {
        sessionStorage.removeItem(key);
      } catch {
        /* Optional local draft. */
      }
      setDone(true);
      await p.refresh();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not save. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (done)
    return (
      <section className="card setup-card">
        <Check aria-hidden="true" />
        <h1>Your profile is ready!</h1>
        <p>
          {role === "worker"
            ? "Show your work or explore jobs near you."
            : role === "employer"
              ? "Post your first job or find skilled workers."
              : "Find a professional for your home or shop."}
        </p>
        <Link
          className="button primary"
          href={
            role === "worker"
              ? "/create"
              : role === "employer"
                ? "/jobs/new"
                : `/workers${selectedSkills[0] ? `?q=${encodeURIComponent(selectedSkills[0])}` : ""}`
          }
        >
          {role === "worker"
            ? "Share my first photo / video"
            : role === "employer"
              ? "Post a job"
              : "Find a worker"}
        </Link>
        <Link
          className="button outline"
          href={role === "worker" ? "/jobs" : "/"}
        >
          {role === "worker" ? "Skip for now — find jobs" : "Go to Home"}
        </Link>
        <p className="muted">
          You can edit your profile or change what you want to do later.
        </p>
      </section>
    );
  return (
    <section className="card setup-card" aria-label="Create your profile">
      <p className="eyebrow">YOUR WORKSAYS PROFILE</p>
      <p className="muted">Step {step} of 4</p>
      <progress aria-label="Profile setup progress" value={step} max={4} />
      <h1>
        {step === 1
          ? "What brings you to WorkSays?"
          : step === 2
            ? "Tell us about yourself"
            : step === 3
              ? role === "worker"
                ? "What work do you do?"
                : "What help do you need?"
              : "Ready to get started?"}
      </h1>
      {step === 1 && (
        <div className="setup-choices">
          {choices.map(({ role: r, title, detail, Icon }) => (
            <button
              key={r}
              className={role === r ? "setup-choice selected" : "setup-choice"}
              aria-pressed={role === r}
              onClick={() => setRole(r)}
            >
              <Icon />
              <span>
                <strong>{title}</strong>
                <small>{detail}</small>
              </span>
            </button>
          ))}
          <p className="muted">
            Choose your main goal. You can change it later.
          </p>
        </div>
      )}
      {step === 2 && (
        <>
          <label className="field">
            <span>
              {role === "employer" ? "Company / contractor name" : "Your name"}
            </span>
            <input
              autoComplete="name"
              value={name}
              maxLength={80}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="field">
            <span>City / area</span>
            <input
              autoComplete="address-level2"
              placeholder="For example, Andheri, Mumbai"
              value={city}
              maxLength={80}
              onChange={(e) => setCity(e.target.value)}
            />
          </label>
          <label className="field">
            <span>Profile photo (optional)</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setError("");
                try {
                  validateUpload(file, "photo");
                  validateMedia(
                    new Uint8Array(await file.slice(0, 64).arrayBuffer()),
                    file.type,
                  );
                  setPhoto(file);
                } catch (err) {
                  setError(
                    err instanceof Error
                      ? err.message
                      : "Choose another photo.",
                  );
                }
                e.target.value = "";
              }}
            />
          </label>
          {preview && (
            <div>
              <img
                className="setup-photo"
                src={preview}
                alt="Profile photo preview"
              />
              <button className="text-link" onClick={() => setPhoto(null)}>
                Remove photo
              </button>
            </div>
          )}
          <p className="muted">You can add or change your photo later.</p>
        </>
      )}
      {step === 3 && (
        <>
          <p>
            {role === "worker"
              ? "Choose your skills. You can choose more than one."
              : "Optional: choose a trade to start your search. You can search for others later."}
          </p>
          <div className="setup-trades">
            {trades.map((trade) => (
              <button
                className={
                  skills.includes(trade) ? "outline selected" : "outline"
                }
                key={trade}
                aria-pressed={skills.includes(trade)}
                onClick={() =>
                  setSkills(
                    skills.includes(trade)
                      ? skills.filter((s) => s !== trade)
                      : [...skills, trade],
                  )
                }
              >
                {trade}
              </button>
            ))}
          </div>
          <label className="field">
            <span>Other skill / trade</span>
            <input
              value={other}
              maxLength={60}
              placeholder="Type your trade"
              onChange={(e) => setOther(e.target.value)}
            />
          </label>
        </>
      )}
      {step === 4 && (
        <>
          <dl className="setup-review">
            <dt>Name</dt>
            <dd>{name}</dd>
            <dt>Location</dt>
            <dd>{city}</dd>
            <dt>Goal</dt>
            <dd>{choices.find((c) => c.role === role)?.title}</dd>
            {role === "worker" && (
              <>
                <dt>Skills</dt>
                <dd>{selectedSkills.join(", ")}</dd>
              </>
            )}
          </dl>
          <p>
            {role === "worker"
              ? "Next, share a photo or video of your work, or skip and explore jobs. Experience and certificates can be added later."
              : role === "employer"
                ? "Next, post a job with the skills, location and pay you need."
                : "Next, browse workers and contact someone about your work."}
          </p>
          <p className="muted">
            Your profile name, city, skills and photo are visible to other
            members. Do not enter your home address.
          </p>
        </>
      )}
      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}
      <div className="setup-controls">
        {step > 1 && (
          <button
            className="outline"
            disabled={busy}
            onClick={() => {
              setError("");
              setStep(step - 1);
            }}
          >
            Back
          </button>
        )}
        <button
          className="primary"
          disabled={busy}
          onClick={() => (step === 4 ? void finish() : next())}
        >
          {busy ? "Saving…" : step === 4 ? "Create my profile" : "Next"}
        </button>
      </div>
    </section>
  );
}

export function RoleHome() {
  const { me } = useWorkSays();
  const role = me?.account_type;
  return (
    <section className="card role-home">
      <div>
        <strong>
          {role === "employer"
            ? "Build your team"
            : role === "customer"
              ? "Find help for your home or shop"
              : "Find your next opportunity"}
        </strong>
        <Link className="text-link" href="/onboarding">
          Change my goal
        </Link>
      </div>
      <div className="role-home-actions">
        <Link
          className="button primary small"
          href={
            role === "employer"
              ? "/jobs/new"
              : role === "customer"
                ? "/workers"
                : "/jobs"
          }
        >
          {role === "employer"
            ? "Post a job"
            : role === "customer"
              ? "Find a worker"
              : "Find jobs"}
        </Link>
        <Link
          className="button outline small"
          href={
            role === "employer"
              ? "/employer"
              : role === "customer"
                ? "/bookings"
                : "/profile/edit"
          }
        >
          {role === "employer"
            ? "View applicants"
            : role === "customer"
              ? "My bookings"
              : "Edit profile"}
        </Link>
      </div>
    </section>
  );
}

