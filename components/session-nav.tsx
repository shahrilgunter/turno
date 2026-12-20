import { currentUserId } from "@/lib/data";
import { signOutAction } from "@/app/auth/actions";
import { Button } from "@/components/ui";

// Server component: reads the session, so it sits inside a Suspense boundary in the layout.
export async function SessionNav() {
  const signedIn = (await currentUserId()) !== null;
  if (!signedIn) return null;
  return (
    <form action={signOutAction}>
      <Button type="submit" variant="secondary" className="h-8 px-3">
        Sign out
      </Button>
    </form>
  );
}
