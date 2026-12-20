import { supabaseServer } from "@/lib/supabase/server";
import { currentUserId } from "@/lib/data";
import { parseIcal } from "@/lib/ical";

// Assumed cleaning window, UTC. Property timezone is not used yet.
// Cleaning starts 10 hours after the checkout date starts (11:00 UTC) and lasts 3 hours.
const CLEAN_START_OFFSET_MS = 10 * 60 * 60 * 1000;
const CLEAN_LENGTH_MS = 3 * 60 * 60 * 1000;
const MAX_FEED_BYTES = 2 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 10_000;

// Blocks obvious internal targets. Does not stop DNS rebinding; see replica/backend.md.
export function isAllowedFeedUrl(raw: string): URL | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) return null;
  if (/^[\d.]+$/.test(host) || host.includes(":")) return null; // IP literals, including IPv6
  return url;
}

export async function addFeed(propertyId: string, rawUrl: string): Promise<void> {
  const url = isAllowedFeedUrl(rawUrl);
  if (!url) throw new Error("Calendar link must be an https:// address with a domain name.");
  const supabase = await supabaseServer();
  const { error } = await supabase
    .from("calendar_feeds")
    .insert({ property_id: propertyId, source: "ical", url: url.toString(), status: "active" });
  if (error) throw new Error(error.message);
}

export async function listFeeds(propertyId: string) {
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from("calendar_feeds")
    .select("id, url, last_synced_at, last_error")
    .eq("property_id", propertyId)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

async function fetchFeed(url: string): Promise<string> {
  const res = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), redirect: "error" });
  if (!res.ok) throw new Error(`Calendar returned HTTP ${res.status}`);
  const buf = await res.arrayBuffer();
  if (buf.byteLength > MAX_FEED_BYTES) throw new Error("Calendar file is too large");
  return new TextDecoder().decode(buf);
}

export async function syncFeed(feedId: string): Promise<{ bookings: number; jobsCreated: number }> {
  const supabase = await supabaseServer();
  const userId = await currentUserId();
  if (!userId) throw new Error("Sign in first");

  const { data: feed, error: feedError } = await supabase
    .from("calendar_feeds")
    .select("id, property_id, url")
    .eq("id", feedId)
    .maybeSingle();
  if (feedError) throw new Error(feedError.message);
  if (!feed) throw new Error("Calendar not found");

  try {
    const bookings = parseIcal(await fetchFeed(feed.url));
    let jobsCreated = 0;

    for (const b of bookings) {
      const { data: row, error: upsertError } = await supabase
        .from("bookings")
        .upsert(
          {
            property_id: feed.property_id,
            feed_id: feed.id,
            external_uid: b.uid,
            guest_name: b.guestName,
            checkin_at: b.checkinAt.toISOString(),
            checkout_at: b.checkoutAt.toISOString(),
            status: "confirmed",
          },
          { onConflict: "feed_id,external_uid" },
        )
        .select("id")
        .single();
      if (upsertError) throw new Error(upsertError.message);

      const start = new Date(b.checkoutAt.getTime() + CLEAN_START_OFFSET_MS);
      const { error: jobError } = await supabase.from("cleaning_jobs").insert({
        property_id: feed.property_id,
        booking_id: row.id,
        starts_at: start.toISOString(),
        ends_at: new Date(start.getTime() + CLEAN_LENGTH_MS).toISOString(),
        status: "unassigned",
      });
      if (jobError && jobError.code !== "23505") throw new Error(jobError.message); // 23505: job already exists
      if (!jobError) jobsCreated++;
    }

    await supabase
      .from("calendar_feeds")
      .update({ last_synced_at: new Date().toISOString(), last_error: null })
      .eq("id", feed.id);
    return { bookings: bookings.length, jobsCreated };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Sync failed";
    await supabase.from("calendar_feeds").update({ last_error: message }).eq("id", feed.id);
    throw new Error(message);
  }
}
