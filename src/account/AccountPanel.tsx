"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { authClient, authErrorMessage } from "./client";
import { lastSync, SYNCED } from "./AccountSync";
import styles from "./account.module.css";

function SyncStatus() {
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    setAt(lastSync());
    const on = () => setAt(lastSync());
    window.addEventListener(SYNCED, on);
    return () => window.removeEventListener(SYNCED, on);
  }, []);
  if (!at) return <p className={styles.muted}>Syncing your progress…</p>;
  const t = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" }).format(at);
  return <p className={styles.muted}>Progress saved to your account · {t}</p>;
}

export function AccountPanel() {
  const { data, isPending } = authClient.useSession();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (isPending) return <p className={styles.muted}>Loading…</p>;

  if (data) {
    return (
      <section className={styles.card}>
        <div className={styles.who}>
          <span className={styles.avatar} aria-hidden="true">
            {data.user.name.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <p className={styles.name}>{data.user.name}</p>
            <p className={styles.muted}>{data.user.email}</p>
          </div>
        </div>
        <SyncStatus />
        <Button onClick={() => authClient.signOut()}>Sign out</Button>
      </section>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password || (mode === "up" && !name.trim())) {
      setError(mode === "up" ? "Enter your name, your email and a password." : "Enter your email and your password.");
      return;
    }
    if (mode === "up" && password.length < 8) {
      setError("Your password must be at least 8 characters long.");
      return;
    }
    setBusy(true);
    setError(null);
    const res =
      mode === "in"
        ? await authClient.signIn.email({ email: email.trim(), password })
        : await authClient.signUp.email({ name: name.trim(), email: email.trim(), password });
    setBusy(false);
    if (res?.error) setError(authErrorMessage(res.error.code, res.error.message));
  };

  const switchMode = () => {
    setMode(mode === "in" ? "up" : "in");
    setError(null);
  };

  return (
    <form className={styles.card} onSubmit={submit} noValidate>
      {mode === "up" && (
        <label className={styles.field}>
          <span>Name</span>
          <input value={name} onChange={(e) => { setName(e.target.value); setError(null); }} autoComplete="given-name" placeholder="Iker" />
        </label>
      )}
      <label className={styles.field}>
        <span>Email</span>
        <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(null); }} autoComplete="email" placeholder="name@example.com" />
      </label>
      <label className={styles.field}>
        <span>Password</span>
        <input
          type="password"
          value={password}
          onChange={(e) => { setPassword(e.target.value); setError(null); }}
          autoComplete={mode === "in" ? "current-password" : "new-password"}
        />
      </label>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <Button variant="primary" block type="submit" disabled={busy}>
        {mode === "in" ? "Sign in" : "Create account"}
      </Button>
      <button type="button" className={styles.switch} onClick={switchMode}>
        {mode === "in" ? "Create account" : "I already have an account"}
      </button>
    </form>
  );
}
