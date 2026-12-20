// Minimal iCalendar (RFC 5545) reader for booking feeds. Reads VEVENT blocks only.
// Times: UTC ("Z") and floating times are read as UTC. Date-only values become midnight UTC.
// Known limit: no timezone (TZID) conversion, no RRULE expansion, no recurrence IDs.

export type IcalBooking = {
  uid: string;
  checkinAt: Date;
  checkoutAt: Date;
  guestName: string | null;
};

function unfold(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    if ((raw.startsWith(" ") || raw.startsWith("\t")) && out.length > 0) {
      out[out.length - 1] += raw.slice(1);
    } else if (raw.length > 0) {
      out.push(raw);
    }
  }
  return out;
}

function parseDate(value: string, isDateOnly: boolean): Date | null {
  if (isDateOnly) {
    const m = /^(\d{4})(\d{2})(\d{2})$/.exec(value);
    if (!m) return null;
    return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  }
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z?$/.exec(value);
  if (!m) return null;
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]));
}

export function parseIcal(text: string): IcalBooking[] {
  const bookings: IcalBooking[] = [];
  let current: Record<string, { value: string; dateOnly: boolean }> | null = null;

  for (const line of unfold(text)) {
    if (line === "BEGIN:VEVENT") {
      current = {};
      continue;
    }
    if (line === "END:VEVENT") {
      if (current) {
        const status = current["STATUS"]?.value?.toUpperCase();
        const uid = current["UID"]?.value;
        const start = current["DTSTART"];
        const end = current["DTEND"];
        if (uid && start && end && status !== "CANCELLED") {
          const checkinAt = parseDate(start.value, start.dateOnly);
          const checkoutAt = parseDate(end.value, end.dateOnly);
          if (checkinAt && checkoutAt && checkoutAt > checkinAt) {
            bookings.push({
              uid,
              checkinAt,
              checkoutAt,
              guestName: current["SUMMARY"]?.value?.slice(0, 200) || null,
            });
          }
        }
      }
      current = null;
      continue;
    }
    if (!current) continue;

    const colon = line.indexOf(":");
    if (colon < 0) continue;
    const head = line.slice(0, colon).split(";");
    const name = head[0].toUpperCase();
    const dateOnly = head.slice(1).some((p) => p.toUpperCase() === "VALUE=DATE");
    current[name] = { value: line.slice(colon + 1).trim(), dateOnly };
  }
  return bookings;
}
