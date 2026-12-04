"use client";
import { useEffect, useState } from "react";
import { configured, supabase } from "@/lib/supabase";
import { CheckCircle2, LoaderCircle } from "lucide-react";
import type { Profile } from "@/lib/demo";
export function Avatar({
  profile,
  large = false,
}: {
  profile?: Profile;
  large?: boolean;
}) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let cancelled = false;
    setUrl("");
    if (configured && profile?.avatar_path)
      void supabase()
        .storage.from("worksays-avatars")
        .createSignedUrl(profile.avatar_path, 3600)
        .then(({ data }) => {
          if (!cancelled && data) setUrl(data.signedUrl);
        });
    return () => {
      cancelled = true;
    };
  }, [profile?.avatar_path]);
  return (
    <span className={`avatar ${large ? "large" : ""}`} aria-hidden="true">
      {url ? (
        <img
          src={url}
          alt=""
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            borderRadius: "50%",
          }}
          onError={() => setUrl("")}
        />
      ) : (
        (profile?.display_name ?? "WorkSays")
          .split(" ")
          .slice(0, 2)
          .map((s) => s[0])
          .join("")
      )}
    </span>
  );
}
export function Empty({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="empty">
      <CheckCircle2 size={32} />
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
export function Field({
  label,
  name,
  type = "text",
  defaultValue,
  required = false,
  placeholder,
  min,
  max,
  children,
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string | number;
  required?: boolean;
  placeholder?: string;
  min?: number | string;
  max?: number | string;
  children?: React.ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children ??
        (type === "textarea" ? (
          <textarea
            name={name}
            defaultValue={defaultValue}
            required={required}
            placeholder={placeholder}
            maxLength={Number(max) || 5000}
          />
        ) : (
          <input
            name={name}
            type={type}
            defaultValue={defaultValue}
            required={required}
            placeholder={placeholder}
            min={min}
            max={max}
            maxLength={type === "text" ? Number(max) || 160 : undefined}
          />
        ))}
    </label>
  );
}
export function Action({
  children,
  onClick,
  className = "",
  disabled = false,
  title,
}: {
  children: React.ReactNode;
  onClick: () => Promise<unknown> | void;
  className?: string;
  disabled?: boolean;
  title?: string;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <span className="action-wrap">
      <button
        type="button"
        className={className}
        disabled={disabled || busy}
        title={title}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            await onClick();
          } catch (e) {
            setError(
              e instanceof Error
                ? e.message
                : "Action failed. Please try again.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? <LoaderCircle size={17} className="spin" /> : children}
      </button>
      {error && (
        <small role="alert" className="error-text">
          {error}
        </small>
      )}
    </span>
  );
}
export function Form({
  children,
  onSubmit,
  submit = "Save changes",
  className = "",
}: {
  children: React.ReactNode;
  onSubmit: (data: FormData) => Promise<void>;
  submit?: string;
  className?: string;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [success, setSuccess] = useState(false);
  return (
    <form
      className={`stack ${className}`}
      onChange={() => setSuccess(false)}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        setBusy(true);
        setError("");
        setSuccess(false);
        try {
          await onSubmit(new FormData(form));
          setSuccess(true);
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not save. Please try again.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      {error && (
        <p role="alert" className="error-text">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="success-text">
          Saved successfully.
        </p>
      )}
      <button className="primary" disabled={busy} type="submit">
        {busy ? "Saving…" : submit}
      </button>
    </form>
  );
}
export const text = (data: FormData, key: string) =>
  String(data.get(key) ?? "").trim();
export const money = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
