import Link from "next/link";
import { currentUserId } from "@/lib/data";
import { signOutAction } from "@/app/auth/actions";
import { Button } from "@/components/ui";

// Server component: reads the session, so it sits inside a Suspense boundary in the layout.
// Signed-out visitors see no navigation, only the login page.
export async function SessionNav() {
  const signedIn = (await currentUserId()) !== null;
  if (!signedIn) return null;
  return (
    <>
      <Link href="/jobs" className="text-text hover:underline">
        Jobs
      </Link>
      <Link href="/properties" className="text-text hover:underline">
        Properties
      </Link>
      <Link href="/team" className="text-text hover:underline">
        Team
      </Link>
      <Link href="/my-jobs" className="text-text hover:underline">
        My jobs
      </Link>
      <form action={signOutAction}>
        <Button type="submit" variant="secondary" className="h-8 px-3">
          Sign out
        </Button>
      </form>
    </>
  );
}
