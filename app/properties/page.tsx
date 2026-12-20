import { connection } from "next/server";
import { Suspense } from "react";
import { listProperties } from "@/lib/data";
import { listFeeds } from "@/lib/calendar";
import { EmptyState } from "@/components/ui";
import { AddPropertyForm } from "./add-property-form";
import { AddFeedForm, SyncFeedButton } from "./feed-controls";

async function PropertiesPageContent() {
  await connection();
  const properties = await listProperties();
  const feedsByProperty = await Promise.all(properties.map((p) => listFeeds(p.id)));

  return (
    <section aria-labelledby="properties-heading" className="flex flex-col gap-8">
      <h1 id="properties-heading" className="text-xl font-bold">
        Properties
      </h1>
      {properties.length === 0 ? (
        <EmptyState title="No properties yet" body="Add your first property below." />
      ) : (
        <ul className="flex flex-col gap-3">
          {properties.map((p) => (
            <li key={p.id} className="rounded-md border border-border bg-surface p-4 shadow-card">
              <p className="font-semibold">{p.name}</p>
              <p className="text-sm text-text-muted">
                {p.address} · {p.timezone}
              </p>
              <div className="mt-3 flex flex-col gap-3 border-t border-border pt-3">
                <p className="text-sm font-semibold">Booking calendars</p>
                {feedsByProperty[properties.indexOf(p)].length === 0 ? (
                  <p className="text-sm text-text-muted">None yet.</p>
                ) : (
                  feedsByProperty[properties.indexOf(p)].map((f) => (
                    <div key={f.id} className="flex flex-col gap-2">
                      <p className="break-all text-xs text-text-muted">{f.url}</p>
                      <p className="text-xs text-text-muted">
                        {f.last_synced_at ? `Last synced ${new Date(f.last_synced_at).toISOString()}` : "Never synced"}
                        {f.last_error ? ` · Error: ${f.last_error}` : ""}
                      </p>
                      <SyncFeedButton feedId={f.id} />
                    </div>
                  ))
                )}
                <AddFeedForm propertyId={p.id} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <AddPropertyForm />
    </section>
  );
}

export default function PropertiesPage() {
  return (
    <Suspense fallback={<p className="text-sm text-text-muted">Loading...</p>}>
      <PropertiesPageContent />
    </Suspense>
  );
}
