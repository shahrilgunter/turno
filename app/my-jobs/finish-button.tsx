"use client";

import { useActionState } from "react";
import { finishMyJobAction, type ActionState } from "@/app/actions";
import { Button, ErrorNote } from "@/components/ui";

const initial: ActionState = {};

export function FinishButton({ jobId }: { jobId: string }) {
  const [state, action, pending] = useActionState(finishMyJobAction.bind(null, jobId), initial);
  return (
    <form action={action} className="flex flex-col gap-2">
      <Button type="submit" disabled={pending}>
        {pending ? "Finishing..." : "Finish job"}
      </Button>
      {state.error ? <ErrorNote message={state.error} /> : null}
    </form>
  );
}
