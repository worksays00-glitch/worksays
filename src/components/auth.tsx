"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { configured, supabase } from "@/lib/supabase";
import { safeNext } from "@/lib/validation";
import { Field, text, Action } from "./ui";
export function Auth(props: { mode: string; studio?: boolean }) {
  return (
    <Suspense fallback={<p>Loading sign in…</p>}>
      <AuthForm {...props} />
    </Suspense>
  );
}
function AuthForm({
  mode,
  studio = false,
}: {
  mode: string;
  studio?: boolean;
}) {
  const params = useSearchParams();
  const studioLogin =
    studio || safeNext(params.get("next")).startsWith("/admin/content-studio");
  const [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [phoneSent, setPhoneSent] = useState(false),
    [phone, setPhone] = useState("");
  const router = useRouter();
  const register = mode === "register",
    reset = mode === "reset-password",
    update = mode === "update-password";
  return (
    <section className="auth-card card">
      <div className="eyebrow">YOUR WORK. YOUR IDENTITY.</div>
      <h1>
        {register
          ? "Join the skilled community"
          : reset
            ? "Reset your password"
            : update
              ? "Choose a new password"
              : studioLogin
                ? "Content Studio sign in"
                : "Welcome back to WorkSays"}
      </h1>
      <p className="muted">
        {studioLogin
          ? "Sign in with your authorized WorkSays account."
          : "Build connections. Find opportunities. Let your work speak."}
      </p>
      {!configured && (
        <p className="notice">
          Account registration is not active yet. You can explore the clearly
          labeled demo while WorkSays is being connected.
        </p>
      )}
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          setNotice("");
          setBusy(true);
          try {
            if (!configured)
              throw new Error("WorkSays authentication is pending connection.");
            const f = new FormData(e.currentTarget);
            const client = supabase();
            const email = text(f, "email"),
              password = text(f, "password");
            const base = window.location.origin;
            const next = safeNext(
              new URLSearchParams(window.location.search).get("next"),
            );
            let result;
            if (register) {
              if (text(f, "name").length < 2)
                throw new Error("Enter your full name.");
              result = await client.auth.signUp({
                email,
                password,
                options: {
                  data: {
                    display_name: text(f, "name"),
                    onboarding_required: true,
                  },
                  emailRedirectTo: `${base}/auth/callback?next=/onboarding`,
                },
              });
              if (!result.error && result.data.session) {
                router.push("/onboarding");
                router.refresh();
              } else if (!result.error)
                setNotice("Check your email to confirm your WorkSays account.");
            } else if (reset) {
              result = await client.auth.resetPasswordForEmail(email, {
                redirectTo: `${base}/auth/callback?next=/update-password`,
              });
              if (!result.error)
                setNotice(
                  "If this address has an account, a reset link will arrive by email.",
                );
            } else if (update) {
              result = await client.auth.updateUser({ password });
              if (!result.error) router.push("/profile");
            } else {
              result = await client.auth.signInWithPassword({
                email,
                password,
              });
              if (!result.error) {
                router.push(next);
                router.refresh();
              }
            }
            if (result?.error) throw result.error;
          } catch (err) {
            setError(
              err instanceof Error
                ? err.message
                : "Sign-in failed. Please try again.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        {register && <Field label="Full name" name="name" required />}
        {!update && (
          <Field label="Email address" name="email" type="email" required />
        )}
        {!reset && (
          <label className="field">
            <span>Password</span>
            <input
              name="password"
              type="password"
              minLength={12}
              maxLength={128}
              required
              autoComplete={
                register || update ? "new-password" : "current-password"
              }
            />
            <small>Use at least 12 characters.</small>
          </label>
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
        <button className="primary" disabled={!configured || busy}>
          {busy
            ? "Please wait…"
            : register
              ? "Create account"
              : reset
                ? "Send reset link"
                : update
                  ? "Update password"
                  : "Sign in"}
        </button>
      </form>
      {!studioLogin &&
        configured &&
        process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true" && (
          <Action
            className="outline full"
            onClick={async () => {
              const { error } = await supabase().auth.signInWithOAuth({
                provider: "google",
                options: {
                  redirectTo: `${window.location.origin}/auth/callback`,
                },
              });
              if (error) throw error;
            }}
          >
            Continue with Google
          </Action>
        )}
      {!studioLogin &&
        configured &&
        process.env.NEXT_PUBLIC_PHONE_AUTH_ENABLED === "true" && (
          <form
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault();
              setError("");
              const f = new FormData(e.currentTarget);
              const result = phoneSent
                ? await supabase().auth.verifyOtp({
                    phone,
                    token: text(f, "otp"),
                    type: "sms",
                  })
                : await supabase().auth.signInWithOtp({ phone });
              if (result.error) setError(result.error.message);
              else if (phoneSent) router.push("/");
              else setPhoneSent(true);
            }}
          >
            <label className="field">
              Mobile number
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91…"
                required
                disabled={phoneSent}
              />
            </label>
            {phoneSent && (
              <Field label="Verification code" name="otp" required />
            )}
            <button className="outline">
              {phoneSent ? "Verify mobile" : "Send mobile code"}
            </button>
          </form>
        )}
      <div className="auth-links">
        {!studioLogin && (
          <Link href={register ? "/login" : "/register"}>
            {register ? "Already a member? Sign in" : "New here? Join WorkSays"}
          </Link>
        )}
        <Link
          href={
            studioLogin
              ? "/reset-password?next=%2Fadmin%2Fcontent-studio"
              : "/reset-password"
          }
        >
          Forgot password?
        </Link>
        <Link href="/">Explore WorkSays</Link>
      </div>
    </section>
  );
}

