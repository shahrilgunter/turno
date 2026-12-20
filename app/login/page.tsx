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

// Abstract brand illustration. Own shapes, not a copy of any other product's artwork.
function Illustration() {
  return (
    <svg aria-hidden="true" viewBox="0 0 400 360" className="h-auto w-full max-w-sm">
      <circle cx="200" cy="180" r="150" className="fill-accent/10" />
      <rect x="110" y="110" width="180" height="150" rx="24" className="fill-accent" />
      <circle cx="165" cy="175" r="12" className="fill-on-accent" />
      <circle cx="235" cy="175" r="12" className="fill-on-accent" />
      <path d="M170 220 q30 22 60 0" fill="none" className="stroke-on-accent" strokeWidth="6" strokeLinecap="round" />
      <path d="M300 70 l10 24 24 10 -24 10 -10 24 -10 -24 -24 -10 24 -10z" className="fill-accent" />
      <circle cx="80" cy="260" r="16" className="fill-accent/40" />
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
      <Button type="submit" disabled={pending} className="h-11 w-full">
        {pending ? "Please wait..." : mode === "in" ? "Sign in to account" : "Create account"}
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
        <Button type="submit" disabled={verifyPending} className="h-11 w-full">
          {verifyPending ? "Please wait..." : "Sign in"}
        </Button>
      </form>
    ) : (
      <form action={sendDispatch} className="flex flex-col gap-4">
        <Field label="Email" htmlFor="code-email">
          <TextInput id="code-email" name="email" type="email" autoComplete="email" required />
        </Field>
        {sendState.error ? <ErrorNote message={sendState.error} /> : null}
        <Button type="submit" disabled={sendPending} className="h-11 w-full">
          {sendPending ? "Sending..." : "Send code"}
        </Button>
      </form>
    );

  const heading = mode === "up" ? "Create your account" : mode === "code" ? "Sign in with a code" : "Welcome back";
  const subtitle =
    mode === "up"
      ? "Set up your workspace to manage cleanings and bookings."
      : "Please enter your account details to access your workspace.";

  return (
    <section
      aria-labelledby="login-heading"
      className="grid overflow-hidden rounded-2xl border border-border bg-bg shadow-sm md:grid-cols-2"
    >
      <div className="hidden flex-col items-center justify-center bg-surface p-10 md:flex">
        <Illustration />
      </div>

      <div className="flex flex-col gap-6 p-8 sm:p-10">
        <div className="flex items-center justify-between">
          <span className="grid h-8 w-8 place-items-center rounded-md bg-accent text-on-accent" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4 4 10-10" />
            </svg>
          </span>
          <div role="tablist" aria-label="Sign in or create account" className="flex rounded-lg bg-surface p-1 text-sm">
            <button
              role="tab"
              aria-selected={mode !== "up"}
              onClick={() => setMode("in")}
              className="whitespace-nowrap rounded-md px-4 py-1.5 aria-selected:bg-bg aria-selected:shadow-sm"
            >
              Sign In
            </button>
            <button
              role="tab"
              aria-selected={mode === "up"}
              onClick={() => setMode("up")}
              className="whitespace-nowrap rounded-md px-4 py-1.5 aria-selected:bg-bg aria-selected:shadow-sm"
            >
              Sign Up
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <h1 id="login-heading" className="text-2xl font-bold">
            {heading}
          </h1>
          <p className="text-sm text-text-muted">{subtitle}</p>
        </div>

        {mode === "code" ? codeForm : passwordForm}

        <div className="flex justify-center text-sm">
          {mode === "code" ? (
            <button type="button" onClick={() => setMode("in")} className="text-accent hover:underline">
              Use a password instead
            </button>
          ) : (
            <button type="button" onClick={() => setMode("code")} className="text-accent hover:underline">
              Sign in with an email code
            </button>
          )}
        </div>

        {providers.length > 0 && mode !== "code" ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3 text-xs text-text-muted">
              <span className="h-px flex-1 bg-border" />
              or continue with
              <span className="h-px flex-1 bg-border" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              {providers.includes("google") ? (
                <form action={oauthDispatch}>
                  <input type="hidden" name="provider" value="google" />
                  <Button type="submit" variant="secondary" className="h-11 w-full" disabled={oauthPending}>
                    Google
                  </Button>
                </form>
              ) : null}
              {providers.includes("apple") ? (
                <form action={oauthDispatch}>
                  <input type="hidden" name="provider" value="apple" />
                  <Button type="submit" variant="secondary" className="h-11 w-full" disabled={oauthPending}>
                    Apple
                  </Button>
                </form>
              ) : null}
            </div>
            {oauthState.error ? <ErrorNote message={oauthState.error} /> : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
