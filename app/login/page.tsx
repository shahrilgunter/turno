"use client";

import { useActionState, useState } from "react";
import { signInAction, signUpAction, type AuthState } from "@/app/auth/actions";
import { Button, ErrorNote, Field, Select, TextInput } from "@/components/ui";

const initial: AuthState = {};

export default function LoginPage() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [signInState, signInDispatch, signInPending] = useActionState(signInAction, initial);
  const [signUpState, signUpDispatch, signUpPending] = useActionState(signUpAction, initial);
  const state = mode === "in" ? signInState : signUpState;
  const action = mode === "in" ? signInDispatch : signUpDispatch;
  const pending = mode === "in" ? signInPending : signUpPending;

  return (
    <section aria-labelledby="login-heading" className="mx-auto flex max-w-sm flex-col gap-6">
      <h1 id="login-heading" className="text-xl font-bold">
        {mode === "in" ? "Sign in" : "Create an account"}
      </h1>

      <div role="tablist" aria-label="Sign in or create account" className="flex gap-2 text-sm">
        <button
          role="tab"
          aria-selected={mode === "in"}
          onClick={() => setMode("in")}
          className="rounded-md px-3 py-2 aria-selected:bg-surface"
        >
          Sign in
        </button>
        <button
          role="tab"
          aria-selected={mode === "up"}
          onClick={() => setMode("up")}
          className="rounded-md px-3 py-2 aria-selected:bg-surface"
        >
          Create account
        </button>
      </div>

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
    </section>
  );
}
