"use client";

import { useActionState } from "react";
import { assignCleanerAction, type ActionState } from "@/app/actions";
import { Button, ErrorNote, Field, Select } from "@/components/ui";

type Cleaner = { id: string; name: string };

const initial: ActionState = {};

export function AssignForm({
  jobId,
  cleaners,
  currentCleanerId,
}: {
  jobId: string;
  cleaners: Cleaner[];
  currentCleanerId: string | null;
}) {
  const [state, action, pending] = useActionState(assignCleanerAction, initial);

  return (
    <form action={action} className="flex max-w-md flex-col gap-4">
      <input type="hidden" name="jobId" value={jobId} />
      <Field label="Assign a cleaner" htmlFor="cleanerId">
        <Select id="cleanerId" name="cleanerId" defaultValue={currentCleanerId ?? ""} required>
          <option value="" disabled>
            Choose a cleaner
          </option>
          {cleaners.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Field>
      {state.error ? <ErrorNote message={state.error} /> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Assigning..." : "Assign cleaner"}
      </Button>
    </form>
  );
}
