"use client";

import { useActionState, useState } from "react";
import {
  oauthAction,
  sendCodeAction,
  signInAction,
  signUpAction,
  verifyCodeAction,
  type AuthState,
} from "@/app/auth/actions";
import { Button, ErrorNote, Field, Select, TextInput } from "@/components/ui";

const initial: AuthState = {};

// Providers show only after you enable them in Supabase and list them in NEXT_PUBLIC_OAUTH_PROVIDERS.
const providers = (process.env.NEXT_PUBLIC_OAUTH_PROVIDERS ?? "")
  .split(",")
  .map((p) => p.trim())
  .filter(Boolean);

function BrandMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className="h-10 w-10 text-accent">
      <circle cx="16" cy="16" r="14" fill="currentColor" />
      <path d="M10 16.5l4 4 8-9" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function LoginPage() {
  const [mode, setMode] = useState<"in" | "code" | "up">("in");
  const [signInState, signInDispatch, signInPending] = useActionState(signInAction, initial);
  const [signUpState, signUpDispatch, signUpPending] = useActionState(signUpAction, initial);
  const [sendState, sendDispatch, sendPending] = useActionState(sendCodeAction, initial);
  const [verifyState, verifyDispatch, verifyPending] = useActionState(verifyCodeAction, initial);
  const [oauthState, oauthDispatch, oauthPending] = useActionState(oauthAction, initial);

  const state = mode === "in" ? signInState : signUpState;
  const action = mode === "in" ? signInDispatch : signUpDispatch;
  const pending = mode === "in" ? signInPending : signUpPending;

  const heading = mode === "in" ? "Sign in" : mode === "code" ? "Sign in with email code" : "Create an account";

  const passwordForm = (
    <form action={action} className="flex flex-col gap-4">
      {mode === "up" ? (
        <>
          <Field label="Full name" htmlFor="full_name">
            <TextInput id="full_name" name="full_name" autoComplete="name" />
          </Field>
          <Field label="I am a" htmlFor="role">
            <Select id="role" name="role" defaultValue="host">
              <option value="host">Host</option>
              <option value="cleaner">Cleaner</option>
            </Select>
          </Field>
        </>
      ) : null}
      <Field label="Email" htmlFor="email">
        <TextInput id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label="Password" htmlFor="password">
        <TextInput
          id="password"
          name="password"
          type="password"
          autoComplete={mode === "in" ? "current-password" : "new-password"}
          minLength={mode === "up" ? 8 : undefined}
          required
        />
      </Field>
      {state.error ? <ErrorNote message={state.error} /> : null}
      {state.message ? (
        <p role="status" className="text-sm text-text-muted">
          {state.message}
        </p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Please wait..." : mode === "in" ? "Sign in" : "Create account"}
      </Button>
    </form>
  );

  const codeForm =
    sendState.step === "verify" ? (
      <form action={verifyDispatch} className="flex flex-col gap-4">
        <input type="hidden" name="email" value={sendState.email} />
        <p role="status" className="text-sm text-text-muted">
          {sendState.message} Enter it below.
        </p>
        <Field label="Code" htmlFor="token">
          <TextInput id="token" name="token" inputMode="numeric" autoComplete="one-time-code" required />
        </Field>
        {verifyState.error ? <ErrorNote message={verifyState.error} /> : null}
        <Button type="submit" disabled={verifyPending}>
          {verifyPending ? "Please wait..." : "Sign in"}
        </Button>
      </form>
    ) : (
      <form action={sendDispatch} className="flex flex-col gap-4">
        <Field label="Email" htmlFor="code-email">
          <TextInput id="code-email" name="email" type="email" autoComplete="email" required />
        </Field>
        {sendState.error ? <ErrorNote message={sendState.error} /> : null}
        <Button type="submit" disabled={sendPending}>
          {sendPending ? "Sending..." : "Send code"}
        </Button>
      </form>
    );

  return (
    <section
      aria-labelledby="login-heading"
      className="mx-auto flex w-full max-w-sm flex-col gap-6 rounded-xl border border-border bg-bg p-8 shadow-sm"
    >
      <div className="flex flex-col items-center gap-2">
        <BrandMark />
        <h1 id="login-heading" className="text-xl font-bold">
          {heading}
        </h1>
      </div>

      <div role="tablist" aria-label="Sign in or create account" className="flex gap-2 text-sm">
        <button
          role="tab"
          aria-selected={mode === "in"}
          onClick={() => setMode("in")}
          className="whitespace-nowrap rounded-md px-3 py-2 aria-selected:bg-surface"
        >
          Password
        </button>
        <button
          role="tab"
          aria-selected={mode === "code"}
          onClick={() => setMode("code")}
          className="whitespace-nowrap rounded-md px-3 py-2 aria-selected:bg-surface"
        >
          Email code
        </button>
        <button
          role="tab"
          aria-selected={mode === "up"}
          onClick={() => setMode("up")}
          className="whitespace-nowrap rounded-md px-3 py-2 aria-selected:bg-surface"
        >
          Create account
        </button>
      </div>

      {mode === "code" ? codeForm : passwordForm}

      {providers.length > 0 ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3 text-xs text-text-muted">
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>
          {providers.includes("google") ? (
            <form action={oauthDispatch}>
              <input type="hidden" name="provider" value="google" />
              <Button type="submit" variant="secondary" className="w-full" disabled={oauthPending}>
                Continue with Google
              </Button>
            </form>
          ) : null}
          {providers.includes("apple") ? (
            <form action={oauthDispatch}>
              <input type="hidden" name="provider" value="apple" />
              <Button type="submit" variant="secondary" className="w-full" disabled={oauthPending}>
                Continue with Apple
              </Button>
            </form>
          ) : null}
          {oauthState.error ? <ErrorNote message={oauthState.error} /> : null}
        </div>
      ) : null}
    </section>
  );
}
