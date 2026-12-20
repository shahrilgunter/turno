"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui";

const KEY = "turno-cookie-choice";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

// Shows once until the visitor picks. Decline and Accept carry equal weight.
export function CookieNotice() {
  // "pending" on the server and before hydration, so nothing flashes; then the stored choice or null.
  const saved = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(KEY),
    () => "pending",
  );
  const [picked, setPicked] = useState<string | null>(null);
  const choice = picked ?? saved;

  if (choice !== null) return null;

  function pick(value: "accepted" | "declined") {
    window.localStorage.setItem(KEY, value);
    setPicked(value);
  }

  return (
    <div
      role="region"
      aria-label="Cookie choice"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md flex-col gap-4 rounded-xl border border-border bg-bg p-5 shadow-lg"
    >
      <p className="text-sm text-text">
        Turno uses essential cookies to keep you signed in. Choose whether to allow optional cookies.
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" onClick={() => pick("declined")}>
          Decline
        </Button>
        <Button onClick={() => pick("accepted")}>Accept</Button>
      </div>
    </div>
  );
}
