// Data layer on Supabase. Every call runs as the signed-in user; RLS (supabase/migrations/0002_rls.sql) decides what comes back.
import { supabaseServer } from "@/lib/supabase/server";

export type JobStatus =
  | "unassigned"
  | "assigned"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "no_show";

export type Property = { id: string; name: string; address: string; timezone: string };
export type Cleaner = { id: string; name: string };
export type CleaningJob = {
  id: string;
  propertyId: string;
  startsAt: string;
  endsAt: string;
  cleanerId: string | null;
  status: JobStatus;
};

export async function currentUserId(): Promise<string | null> {
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

export async function listProperties(): Promise<Property[]> {
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from("properties")
    .select("id, name, address, timezone")
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map((p) => ({ id: p.id, name: p.name, address: p.address, timezone: p.timezone }));
}

export async function addProperty(input: { name: string; address: string; timezone: string }): Promise<void> {
  const supabase = await supabaseServer();
  const ownerId = await currentUserId();
  if (!ownerId) throw new Error("Sign in first");
  const { error } = await supabase.from("properties").insert({ owner_id: ownerId, ...input });
  if (error) throw new Error(error.message);
}

export async function listCleaners(): Promise<Cleaner[]> {
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from("teams")
    .select("cleaner:profiles!teams_cleaner_id_fkey(id, full_name, email)")
    .eq("status", "active");
  if (error) throw new Error(error.message);
  return (data ?? [])
    .map((row) => row.cleaner as unknown as { id: string; full_name: string | null; email: string } | null)
    .filter((c): c is { id: string; full_name: string | null; email: string } => c !== null)
    .map((c) => ({ id: c.id, name: c.full_name ?? c.email }));
}

function toJob(row: {
  id: string;
  property_id: string;
  starts_at: string;
  ends_at: string;
  cleaner_id: string | null;
  status: string;
}): CleaningJob {
  return {
    id: row.id,
    propertyId: row.property_id,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    cleanerId: row.cleaner_id,
    status: row.status as JobStatus,
  };
}

export async function listJobs(): Promise<CleaningJob[]> {
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from("cleaning_jobs")
    .select("id, property_id, starts_at, ends_at, cleaner_id, status")
    .order("starts_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map(toJob);
}

export async function getJob(id: string): Promise<CleaningJob | undefined> {
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from("cleaning_jobs")
    .select("id, property_id, starts_at, ends_at, cleaner_id, status")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toJob(data) : undefined;
}

export async function assignCleaner(jobId: string, cleanerId: string): Promise<void> {
  const supabase = await supabaseServer();
  const { error } = await supabase
    .from("cleaning_jobs")
    .update({ cleaner_id: cleanerId, status: "assigned" })
    .eq("id", jobId)
    .in("status", ["unassigned", "assigned"]);
  if (error) {
    // 23P01 = exclusion_violation: the cleaner already has an overlapping job (schema.sql)
    if (error.code === "23P01") throw new Error("That cleaner already has an overlapping job");
    throw new Error(error.message);
  }
}

export async function setJobStatus(jobId: string, status: JobStatus): Promise<void> {
  const supabase = await supabaseServer();
  const { error } = await supabase.from("cleaning_jobs").update({ status }).eq("id", jobId);
  if (error) throw new Error(error.message);
}

// Manual payments (no provider yet). Host records what they paid the cleaner outside the app.
export type Payment = { id: string; amountMinor: number; currency: string; createdAt: string };

export async function listPaymentsForJob(jobId: string): Promise<Payment[]> {
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from("payments")
    .select("id, amount_minor, currency, created_at")
    .eq("job_id", jobId)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map((p) => ({ id: p.id, amountMinor: p.amount_minor, currency: p.currency, createdAt: p.created_at }));
}

export async function recordManualPayment(jobId: string, amountMinor: number, currency: string): Promise<void> {
  const supabase = await supabaseServer();
  const payerId = await currentUserId();
  if (!payerId) throw new Error("Sign in first");
  const { data: job, error: jobError } = await supabase
    .from("cleaning_jobs")
    .select("cleaner_id")
    .eq("id", jobId)
    .maybeSingle();
  if (jobError) throw new Error(jobError.message);
  if (!job?.cleaner_id) throw new Error("This job has no cleaner to pay");
  const { error } = await supabase.from("payments").insert({
    job_id: jobId,
    payer_id: payerId,
    payee_id: job.cleaner_id,
    amount_minor: amountMinor,
    currency,
    status: "paid",
  });
  if (error) throw new Error(error.message);
}

// Team invites. Host invites by email; invited cleaner accepts from their own account.
export type TeamEntry = { id: string; name: string; status: "invited" | "active" };

export async function listHostTeam(): Promise<TeamEntry[]> {
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from("teams")
    .select("id, invite_email, status, cleaner:profiles!teams_cleaner_id_fkey(full_name, email)")
    .in("status", ["invited", "active"])
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => {
    const cleaner = row.cleaner as unknown as { full_name: string | null; email: string } | null;
    return {
      id: row.id,
      name: cleaner ? cleaner.full_name ?? cleaner.email : row.invite_email ?? "Unknown",
      status: row.status as "invited" | "active",
    };
  });
}

export async function inviteCleaner(email: string): Promise<void> {
  const supabase = await supabaseServer();
  const hostId = await currentUserId();
  if (!hostId) throw new Error("Sign in first");
  const { error } = await supabase
    .from("teams")
    .insert({ host_id: hostId, invite_email: email.trim().toLowerCase(), status: "invited" });
  if (error) {
    if (error.code === "23505") throw new Error("That email already has a pending invite");
    throw new Error(error.message);
  }
}

// Invites addressed to the signed-in user's email (RLS: teams_invitee_read).
export async function listMyInvites(): Promise<{ id: string }[]> {
  const supabase = await supabaseServer();
  const { data, error } = await supabase.from("teams").select("id").eq("status", "invited");
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function acceptInvite(teamId: string): Promise<void> {
  const supabase = await supabaseServer();
  const cleanerId = await currentUserId();
  if (!cleanerId) throw new Error("Sign in first");
  const { error } = await supabase
    .from("teams")
    .update({ cleaner_id: cleanerId, status: "active" })
    .eq("id", teamId)
    .eq("status", "invited");
  if (error) throw new Error(error.message);
}

export async function getMyRole(): Promise<"host" | "cleaner" | "admin" | null> {
  const supabase = await supabaseServer();
  const userId = await currentUserId();
  if (!userId) return null;
  const { data, error } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.role as "host" | "cleaner" | "admin" | undefined) ?? null;
}

// Cleaner job actions. RLS (jobs_cleaner_read, jobs_cleaner_update) limits rows to jobs assigned to the user,
// and the trigger guard_cleaner_job_update limits changes to status and check-in times.
export type MyJob = {
  id: string;
  startsAt: string;
  endsAt: string;
  status: JobStatus;
  checkedInAt: string | null;
  checkedOutAt: string | null;
  propertyName: string;
  propertyAddress: string;
};

export async function listMyJobs(): Promise<MyJob[]> {
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from("cleaning_jobs")
    .select("id, starts_at, ends_at, status, checked_in_at, checked_out_at, property:properties(name, address)")
    .order("starts_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map((j) => {
    const property = j.property as unknown as { name: string; address: string } | null;
    return {
      id: j.id,
      startsAt: j.starts_at,
      endsAt: j.ends_at,
      status: j.status as JobStatus,
      checkedInAt: j.checked_in_at,
      checkedOutAt: j.checked_out_at,
      propertyName: property?.name ?? "Unknown property",
      propertyAddress: property?.address ?? "",
    };
  });
}

async function transitionMyJob(jobId: string, from: JobStatus, patch: Record<string, string>): Promise<void> {
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from("cleaning_jobs")
    .update(patch)
    .eq("id", jobId)
    .eq("status", from)
    .select("id");
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) throw new Error("Job is not in the expected state. Reload and try again.");
}

// Room checklist: each room has a before and an after photo. Keys are "<room>:before" and "<room>:after".
export const CHECKLIST_ROOMS = [
  { key: "kitchen", label: "Kitchen" },
  { key: "bathroom", label: "Bathroom" },
  { key: "bedroom", label: "Bedroom" },
  { key: "living", label: "Living area" },
] as const;
export const CHECKLIST_ITEM_KEYS = CHECKLIST_ROOMS.flatMap((r) => [`${r.key}:before`, `${r.key}:after`]);

export type ChecklistItem = { key: string; photoPaths: string[] };

export async function startMyJob(jobId: string): Promise<void> {
  await transitionMyJob(jobId, "assigned", { status: "in_progress", checked_in_at: new Date().toISOString() });
  const supabase = await supabaseServer();
  const { error } = await supabase
    .from("checklist_runs")
    .insert(CHECKLIST_ITEM_KEYS.map((item_key) => ({ job_id: jobId, item_key, photo_paths: [] })));
  if (error) throw new Error(error.message);
}

export async function listChecklist(jobId: string): Promise<ChecklistItem[]> {
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from("checklist_runs")
    .select("item_key, photo_paths")
    .eq("job_id", jobId);
  if (error) throw new Error(error.message);
  const byKey = new Map((data ?? []).map((r) => [r.item_key as string, (r.photo_paths as string[]) ?? []]));
  return CHECKLIST_ITEM_KEYS.map((key) => ({ key, photoPaths: byKey.get(key) ?? [] }));
}

export async function addChecklistPhoto(jobId: string, itemKey: string, file: File): Promise<void> {
  if (!CHECKLIST_ITEM_KEYS.includes(itemKey as (typeof CHECKLIST_ITEM_KEYS)[number])) throw new Error("Unknown checklist item");
  if (file.size === 0 || file.size > 5 * 1024 * 1024) throw new Error("Photo must be 5 MB or smaller");
  const types = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
  if (!types.includes(file.type)) throw new Error("Photo must be jpeg, png, webp, heic or heif");
  const supabase = await supabaseServer();
  const ext = { "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif" }[file.type] ?? "jpg";
  const path = `${jobId}/${itemKey.replace(":", "-")}/${crypto.randomUUID()}.${ext}`;
  const { error: uploadError } = await supabase.storage.from("job-photos").upload(path, file, { contentType: file.type });
  if (uploadError) throw new Error(uploadError.message);

  const { data: row, error: readError } = await supabase
    .from("checklist_runs")
    .select("photo_paths")
    .eq("job_id", jobId)
    .eq("item_key", itemKey)
    .maybeSingle();
  if (readError) throw new Error(readError.message);
  if (!row) throw new Error("Checklist not started for this job");
  const { error } = await supabase
    .from("checklist_runs")
    .update({ photo_paths: [...((row.photo_paths as string[]) ?? []), path], done_at: new Date().toISOString() })
    .eq("job_id", jobId)
    .eq("item_key", itemKey);
  if (error) throw new Error(error.message);
}

export async function photoUrl(path: string): Promise<string | null> {
  const supabase = await supabaseServer();
  const { data, error } = await supabase.storage.from("job-photos").createSignedUrl(path, 600);
  if (error) return null;
  return data.signedUrl;
}

export async function finishMyJob(jobId: string): Promise<void> {
  const items = await listChecklist(jobId);
  const missing = items.filter((i) => i.photoPaths.length === 0).map((i) => i.key);
  if (missing.length > 0) throw new Error(`Add a photo for every item first. Missing: ${missing.length}`);
  await transitionMyJob(jobId, "in_progress", { status: "completed", checked_out_at: new Date().toISOString() });
}
