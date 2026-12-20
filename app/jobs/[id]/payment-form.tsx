"use client";

import { useActionState } from "react";
import { recordPaymentAction, type ActionState } from "@/app/actions";
import { Button, ErrorNote, Field, TextInput } from "@/components/ui";

const initial: ActionState = {};

export function PaymentForm({ jobId }: { jobId: string }) {
  const [state, action, pending] = useActionState(recordPaymentAction, initial);

  return (
    <form action={action} className="flex max-w-md flex-col gap-4" aria-labelledby="payment-heading">
      <h2 id="payment-heading" className="text-lg font-semibold">
        Record payment to cleaner
      </h2>
      <p className="text-sm text-text-muted">Paid outside the app. This records it only.</p>
      <input type="hidden" name="jobId" value={jobId} />
      <Field label="Amount" htmlFor="amount">
        <TextInput id="amount" name="amount" inputMode="decimal" placeholder="80.00" required />
      </Field>
      <Field label="Currency" htmlFor="currency">
        <TextInput id="currency" name="currency" defaultValue="USD" maxLength={3} required />
      </Field>
      {state.error ? <ErrorNote message={state.error} /> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : "Record payment"}
      </Button>
    </form>
  );
}
