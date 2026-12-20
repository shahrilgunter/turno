import { Suspense } from "react";
import { CHECKLIST_ROOMS, getMyRole, listChecklist, listMyJobs, photoUrl } from "@/lib/data";
import { Button, EmptyState, StatusBadge } from "@/components/ui";
import { startMyJobAction } from "@/app/actions";
import { ChecklistPhotoForm } from "./checklist-item";
import { FinishButton } from "./finish-button";

function formatTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" });
}

async function MyJobsContent() {
  const role = await getMyRole();
  if (role !== "cleaner") {
    return <EmptyState title="Cleaner accounts only" body="Hosts manage jobs on the Jobs page." />;
  }

  const jobs = await listMyJobs();
  const checklists = await Promise.all(
    jobs.map(async (job) => (job.status === "in_progress" || job.status === "completed" ? listChecklist(job.id) : [])),
  );
  const urls = new Map<string, string | null>();
  for (const list of checklists) {
    for (const item of list) {
      for (const path of item.photoPaths) {
        if (!urls.has(path)) urls.set(path, await photoUrl(path));
      }
    }
  }
  return (
    <section aria-labelledby="my-jobs-heading" className="flex flex-col gap-6">
      <h1 id="my-jobs-heading" className="text-xl font-bold">
        My jobs
      </h1>
      {jobs.length === 0 ? (
        <EmptyState title="No jobs yet" body="Jobs assigned to you by a host appear here." />
      ) : (
        <ul className="flex flex-col gap-3">
          {jobs.map((job, idx) => (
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
                <div className="flex flex-col gap-4 border-t border-border pt-4">
                  <p className="text-sm font-semibold">Room photos: before and after</p>
                  {CHECKLIST_ROOMS.map((room) => (
                    <div key={room.key} className="grid gap-3 sm:grid-cols-2">
                      {(["before", "after"] as const).map((phase) => {
                        const itemKey = `${room.key}:${phase}`;
                        const item = checklists[idx].find((i) => i.key === itemKey);
                        return (
                          <div key={itemKey} className="flex flex-col gap-2">
                            <p className="text-sm font-semibold">
                              {room.label}, {phase}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {(item?.photoPaths ?? []).map((path) =>
                                urls.get(path) ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img key={path} src={urls.get(path) ?? ""} alt={`${room.label} ${phase}`} className="h-20 w-20 rounded object-cover" />
                                ) : null,
                              )}
                            </div>
                            <ChecklistPhotoForm jobId={job.id} itemKey={itemKey} label="Add photo" disabled={false} />
                          </div>
                        );
                      })}
                    </div>
                  ))}
                  <FinishButton jobId={job.id} />
                </div>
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
