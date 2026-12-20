"use client";

import { useActionState } from "react";
import { addFeedAction, syncFeedAction, type ActionState } from "@/app/actions";
import { Button, ErrorNote, Field, TextInput } from "@/components/ui";

const initial: ActionState = {};

export function SyncFeedButton({ feedId }: { feedId: string }) {
  const [state, action, pending] = useActionState(syncFeedAction.bind(null, feedId), initial);
  return (
    <form action={action} className="flex flex-col gap-2">
      <Button type="submit" disabled={pending}>
        {pending ? "Syncing..." : "Sync now"}
      </Button>
      {state.error ? <ErrorNote message={state.error} /> : null}
    </form>
  );
}

export function AddFeedForm({ propertyId }: { propertyId: string }) {
  const [state, action, pending] = useActionState(addFeedAction, initial);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="propertyId" value={propertyId} />
      <Field label="Booking calendar link (iCal, https)" htmlFor={`feed-${propertyId}`}>
        <TextInput id={`feed-${propertyId}`} name="url" type="url" required />
      </Field>
      {state.error ? <ErrorNote message={state.error} /> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Adding..." : "Add calendar"}
      </Button>
    </form>
  );
}
