"use client";

import { useActionState } from "react";
import { addPhotoAction, type ActionState } from "@/app/actions";
import { Button, ErrorNote } from "@/components/ui";

const initial: ActionState = {};

export function ChecklistPhotoForm({ jobId, itemKey, label, disabled }: { jobId: string; itemKey: string; label: string; disabled: boolean }) {
  const [state, action, pending] = useActionState(addPhotoAction.bind(null, jobId, itemKey), initial);
  return (
    <form action={action} className="flex flex-col gap-2">
      <label className="text-sm" htmlFor={`photo-${jobId}-${itemKey}`}>
        {label}
      </label>
      <input
        id={`photo-${jobId}-${itemKey}`}
        name="photo"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        required
        disabled={disabled || pending}
        className="text-sm"
      />
      <Button type="submit" disabled={disabled || pending}>
        {pending ? "Uploading..." : "Add photo"}
      </Button>
      {state.error ? <ErrorNote message={state.error} /> : null}
    </form>
  );
}
