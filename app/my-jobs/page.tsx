import { Suspense } from "react";
import { getMyRole, listMyJobs } from "@/lib/data";
import { Button, EmptyState, StatusBadge } from "@/components/ui";
import { finishMyJobAction, startMyJobAction } from "@/app/actions";

function formatTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" });
}

async function MyJobsContent() {
  const role = await getMyRole();
  if (role !== "cleaner") {
    return <EmptyState title="Cleaner accounts only" body="Hosts manage jobs on the Jobs page." />;
  }

  const jobs = await listMyJobs();
  return (
    <section aria-labelledby="my-jobs-heading" className="flex flex-col gap-6">
      <h1 id="my-jobs-heading" className="text-xl font-bold">
        My jobs
      </h1>
      {jobs.length === 0 ? (
        <EmptyState title="No jobs yet" body="Jobs assigned to you by a host appear here." />
      ) : (
        <ul className="flex flex-col gap-3">
          {jobs.map((job) => (
            <li key={job.id} className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex flex-col">
                  <span className="font-semibold">{job.propertyName}</span>
                  <span className="text-sm text-text-muted">{job.propertyAddress}</span>
                </div>
                <StatusBadge status={job.status} />
              </div>
              <span className="text-sm">
                {formatTime(job.startsAt)} to {formatTime(job.endsAt)} (UTC)
              </span>
              {job.checkedInAt ? <span className="text-sm text-text-muted">Checked in {formatTime(job.checkedInAt)}</span> : null}
              {job.status === "assigned" ? (
                <form action={startMyJobAction.bind(null, job.id)}>
                  <Button type="submit">Start job</Button>
                </form>
              ) : null}
              {job.status === "in_progress" ? (
                <form action={finishMyJobAction.bind(null, job.id)}>
                  <Button type="submit">Finish job</Button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function MyJobsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-text-muted">Loading...</p>}>
      <MyJobsContent />
    </Suspense>
  );
}
