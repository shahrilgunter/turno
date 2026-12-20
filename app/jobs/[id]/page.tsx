import { connection } from "next/server";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getJob, listCleaners, listPaymentsForJob, listProperties } from "@/lib/data";
import { Button, StatusBadge } from "@/components/ui";
import { AssignForm } from "./assign-form";
import { setJobStatusAction } from "@/app/actions";
import { PaymentForm } from "./payment-form";

async function JobDetailPageContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const job = await getJob(id);
  if (!job) notFound();

  const [properties, cleaners] = await Promise.all([listProperties(), listCleaners()]);
  const payments = job.status === "completed" ? await listPaymentsForJob(job.id) : [];
  const property = properties.find((p) => p.id === job.propertyId);
  const cleaner = cleaners.find((c) => c.id === job.cleanerId);
  const fmt = (iso: string) =>
    new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) + " UTC";

  return (
    <section aria-labelledby="job-heading" className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 id="job-heading" className="text-xl font-bold">
          {property?.name ?? "Cleaning"}
        </h1>
        <StatusBadge status={job.status} />
      </div>

      <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-sm">
        <dt className="text-text-muted">Starts</dt>
        <dd>
          <time dateTime={job.startsAt}>{fmt(job.startsAt)}</time>
        </dd>
        <dt className="text-text-muted">Ends</dt>
        <dd>
          <time dateTime={job.endsAt}>{fmt(job.endsAt)}</time>
        </dd>
        <dt className="text-text-muted">Address</dt>
        <dd>{property?.address}</dd>
        <dt className="text-text-muted">Cleaner</dt>
        <dd>{cleaner?.name ?? "Not assigned"}</dd>
      </dl>

      {job.status === "unassigned" || job.status === "assigned" ? (
        <AssignForm jobId={job.id} cleaners={cleaners} currentCleanerId={job.cleanerId} />
      ) : null}

      {job.status === "assigned" ? (
        <form
          action={async () => {
            "use server";
            await setJobStatusAction(job.id, "completed");
          }}
        >
          <Button type="submit" variant="secondary">
            Mark completed
          </Button>
        </form>
      ) : null}

      {job.status === "completed" ? (
        <>
          <section aria-labelledby="payments-heading" className="flex flex-col gap-2">
            <h2 id="payments-heading" className="text-lg font-semibold">
              Payments
            </h2>
            {payments.length === 0 ? (
              <p className="text-sm text-text-muted">No payment recorded yet.</p>
            ) : (
              <ul className="flex flex-col gap-1 text-sm">
                {payments.map((pay) => (
                  <li key={pay.id}>
                    {(pay.amountMinor / 100).toFixed(2)} {pay.currency} · {new Date(pay.createdAt).toLocaleDateString("en-US", { timeZone: "UTC" })}
                  </li>
                ))}
              </ul>
            )}
          </section>
          <PaymentForm jobId={job.id} />
        </>
      ) : null}
    </section>
  );
}

export default function JobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-text-muted">Loading...</p>}>
      <JobDetailPageContent params={params} />
    </Suspense>
  );
}
