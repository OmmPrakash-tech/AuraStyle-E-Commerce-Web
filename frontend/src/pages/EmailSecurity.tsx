import React, { useState } from "react";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useStore } from "../hooks/useStore";
import { Button } from "../components/Common/Button";
import { ErrorNotice, Field } from "../components/Common/Commerce";

export function EmailVerificationNotice() {
  const user = useAuth((s) => s.user);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  if (!user) return null;
  if (user.emailVerified)
    return (
      <p className="text-sm" role="status">
        Email verified
      </p>
    );
  async function resend() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      setMessage((await api.post("/auth/resend-verification")).data.message);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="aura-panel space-y-3" aria-label="Email verification">
      <h2 className="text-xl font-serif">Verify your email</h2>
      <p className="text-sm break-words">
        Confirm {user.email} before placing an order. If email delivery is
        configured, your registration link will arrive shortly.
      </p>
      <p className="text-sm">
        Already opened your link in another tab? Refresh your verification
        status here.
      </p>
      <ErrorNotice message={error} />
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button disabled={busy} onClick={resend}>
          {busy ? "Please wait…" : "Resend verification email"}
        </Button>
        <Button
          variant="secondary"
          onClick={() => useAuth.getState().refresh()}
        >
          Refresh verification status
        </Button>
      </div>
    </section>
  );
}

export function EmailSecurity({
  mode,
}: {
  mode: "forgot-password" | "reset-password" | "verify-email";
}) {
  // Capture the secret in memory and remove it from this tab's address/history.
  // Explicit confirmation prevents email link scanners from consuming tokens.
  const [token] = useState(() => {
    const value = window.location.hash.split("/")[1] || "";
    if (value)
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.search}#${mode}`,
      );
    return value;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setMessage("");
    const values = Object.fromEntries(new FormData(e.currentTarget));
    if (
      mode === "reset-password" &&
      values.newPassword !== values.confirmPassword
    ) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const result = await api.post(
        `/auth/${mode}`,
        mode === "forgot-password"
          ? values
          : { token, newPassword: values.newPassword },
      );
      setMessage(result.data.message);
      setDone(true);
      if (mode !== "forgot-password") await useAuth.getState().refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  const title =
    mode === "forgot-password"
      ? "Forgot your password?"
      : mode === "reset-password"
        ? "Set a new password"
        : "Confirm your email";
  return (
    <div className="max-w-lg mx-auto px-5 py-12">
      <section className="aura-panel space-y-6">
        <h1 className="text-3xl font-serif italic">{title}</h1>
        <p className="text-sm text-neutral-500">
          {mode === "forgot-password"
            ? "Enter your account email and we’ll queue a secure reset link. Check your spam folder too."
            : mode === "reset-password"
              ? "Choose a password of 12–128 characters. Resetting signs out all your devices."
              : "Confirm that you own this email address to complete your account setup."}
        </p>
        <ErrorNotice message={error} />
        {message && <p role="status">{message}</p>}
        {!done && (
          <form onSubmit={submit} className="space-y-4">
            {mode === "forgot-password" && (
              <Field
                label="Account email"
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
              />
            )}
            {mode === "reset-password" && (
              <>
                <Field
                  label="New password"
                  name="newPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={12}
                  maxLength={128}
                />
                <Field
                  label="Confirm new password"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={12}
                  maxLength={128}
                />
              </>
            )}
            {mode !== "forgot-password" && !token ? (
              <ErrorNotice message="This page needs the full link from your email. Reopen it or request a new link." />
            ) : (
              <Button type="submit" disabled={busy} className="w-full">
                {busy
                  ? "Please wait…"
                  : mode === "forgot-password"
                    ? "Send reset link"
                    : mode === "reset-password"
                      ? "Reset password"
                      : "Verify email"}
              </Button>
            )}
          </form>
        )}
        <div className="flex flex-wrap gap-4 text-sm">
          <button
            className="underline"
            onClick={() => useStore.getState().setActivePage("profile")}
          >
            Back to account
          </button>
          {mode === "reset-password" && (
            <button
              className="underline"
              onClick={() =>
                useStore.getState().setActivePage("forgot-password")
              }
            >
              Request a new reset link
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
