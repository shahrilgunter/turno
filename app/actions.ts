"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { addFeed, syncFeed } from "@/lib/calendar";
import { addChecklistPhoto } from "@/lib/data";
import { acceptInvite, addProperty, assignCleaner, finishMyJob, inviteCleaner, recordManualPayment, setJobStatus, startMyJob, type JobStatus } from "@/lib/data";

export type ActionState = { error?: string };

export async function addPropertyAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const name = String(formData.get("name") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const timezone = String(formData.get("timezone") ?? "").trim();
  if (!name || !address || !timezone) return { error: "Name, address and timezone are required." };
  await addProperty({ name, address, timezone });
  revalidatePath("/properties");
  redirect("/properties");
}

export async function assignCleanerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const jobId = String(formData.get("jobId"));
  const cleanerId = String(formData.get("cleanerId") ?? "");
  if (!cleanerId) return { error: "Choose a cleaner." };
  try {
    await assignCleaner(jobId, cleanerId);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not assign." };
  }
  revalidatePath(`/jobs/${jobId}`);
  revalidatePath("/jobs");
  return {};
}

export async function setJobStatusAction(jobId: string, status: JobStatus) {
  await setJobStatus(jobId, status);
  revalidatePath(`/jobs/${jobId}`);
  revalidatePath("/jobs");
}

export async function recordPaymentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const jobId = String(formData.get("jobId"));
  const amount = Number(String(formData.get("amount") ?? "").trim());
  const currency = String(formData.get("currency") ?? "USD").trim().toUpperCase();
  if (!Number.isFinite(amount) || amount <= 0) return { error: "Enter an amount greater than zero." };
  if (!/^[A-Z]{3}$/.test(currency)) return { error: "Currency must be a 3-letter code, like USD." };
  try {
    await recordManualPayment(jobId, Math.round(amount * 100), currency);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not record payment." };
  }
  revalidatePath(`/jobs/${jobId}`);
  return {};
}

export async function inviteCleanerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Enter a valid email address." };
  try {
    await inviteCleaner(email);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not send invite." };
  }
  revalidatePath("/team");
  return {};
}

export async function acceptInviteAction(teamId: string) {
  await acceptInvite(teamId);
  revalidatePath("/team");
  revalidatePath("/jobs");
}

export async function startMyJobAction(jobId: string) {
  await startMyJob(jobId);
  revalidatePath("/my-jobs");
}

// Bound with jobId by the Finish button.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function finishMyJobAction(jobId: string, _prev: ActionState, _formData: FormData): Promise<ActionState> {
  try {
    await finishMyJob(jobId);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not finish job." };
  }
  revalidatePath("/my-jobs");
  return {};
}

export async function addFeedAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const propertyId = String(formData.get("propertyId"));
  const url = String(formData.get("url") ?? "");
  try {
    await addFeed(propertyId, url);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not add calendar." };
  }
  revalidatePath("/properties");
  return {};
}

// Bound with feedId; the state and form arguments are required by useActionState.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function syncFeedAction(feedId: string, _prev: ActionState, _formData: FormData): Promise<ActionState> {
  try {
    await syncFeed(feedId);
  } catch (e) {
    revalidatePath("/properties");
    return { error: e instanceof Error ? e.message : "Sync failed." };
  }
  revalidatePath("/properties");
  revalidatePath("/jobs");
  return {};
}

// Bound with jobId and itemKey by the checklist form.
export async function addPhotoAction(jobId: string, itemKey: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const file = formData.get("photo");
  if (!(file instanceof File)) return { error: "Choose a photo." };
  try {
    await addChecklistPhoto(jobId, itemKey, file);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Upload failed." };
  }
  revalidatePath("/my-jobs");
  return {};
}
