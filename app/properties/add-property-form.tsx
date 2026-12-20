"use client";

import { useActionState } from "react";
import { addPropertyAction, type ActionState } from "@/app/actions";
import { Button, ErrorNote, Field, TextInput } from "@/components/ui";

const initial: ActionState = {};

export function AddPropertyForm() {
  const [state, action, pending] = useActionState(addPropertyAction, initial);

  return (
    <form action={action} className="flex max-w-md flex-col gap-4" aria-labelledby="add-heading">
      <h2 id="add-heading" className="text-lg font-semibold">
        Add a property
      </h2>
      <Field label="Name" htmlFor="name">
        <TextInput id="name" name="name" required autoComplete="off" />
      </Field>
      <Field label="Address" htmlFor="address">
        <TextInput id="address" name="address" required autoComplete="street-address" />
      </Field>
      <Field label="Timezone" htmlFor="timezone">
        <TextInput id="timezone" name="timezone" required placeholder="America/New_York" />
      </Field>
      {state.error ? <ErrorNote message={state.error} /> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save property"}
      </Button>
    </form>
  );
}
