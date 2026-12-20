"use client";

import { useActionState } from "react";
import { inviteCleanerAction, type ActionState } from "@/app/actions";
import { Button, ErrorNote, Field, TextInput } from "@/components/ui";

const initial: ActionState = {};

export function InviteForm() {
  const [state, action, pending] = useActionState(inviteCleanerAction, initial);

  return (
    <form action={action} className="flex max-w-md flex-col gap-4" aria-labelledby="invite-heading">
      <h2 id="invite-heading" className="text-lg font-semibold">
        Invite a cleaner
      </h2>
      <p className="text-sm text-text-muted">
        The cleaner signs in with this email and accepts from their Invitations page. No email is sent yet.
      </p>
      <Field label="Cleaner's email" htmlFor="invite-email">
        <TextInput id="invite-email" name="email" type="email" autoComplete="off" required />
      </Field>
      {state.error ? <ErrorNote message={state.error} /> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Inviting..." : "Send invite"}
      </Button>
    </form>
  );
}
