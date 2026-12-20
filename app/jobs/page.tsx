import { connection } from "next/server";
import { Suspense } from "react";
import Link from "next/link";
import { listJobs, listProperties } from "@/lib/data";
import { EmptyState, StatusBadge } from "@/components/ui";

async function JobsPageContent() {
  await connection();
  const [jobs, properties] = await Promise.all([listJobs(), listProperties()]);
  const propertyName = new Map(properties.map((p) => [p.id, p.name]));

  return (
    <section aria-labelledby="jobs-heading" className="flex flex-col gap-6">
      <h1 id="jobs-heading" className="text-xl font-bold">
        Cleaning jobs
      </h1>
      {jobs.length === 0 ? (
        <EmptyState title="No cleanings yet" body="Cleanings appear here when a booking needs one." />
      ) : (
        <ul className="flex flex-col gap-3">
          {jobs.map((job) => (
            <li key={job.id}>
              <Link
                href={`/jobs/${job.id}`}
                className="flex items-center justify-between rounded-md border border-border bg-surface p-4 shadow-card hover:bg-bg focus-visible:outline-accent"
              >
                <span className="flex flex-col">
                  <span className="font-semibold">{propertyName.get(job.propertyId) ?? "Unknown property"}</span>
                  <time dateTime={job.startsAt} className="text-sm text-text-muted">
                    {new Date(job.startsAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })} UTC
                  </time>
                </span>
                <StatusBadge status={job.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function JobsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-text-muted">Loading...</p>}>
      <JobsPageContent />
    </Suspense>
  );
}
