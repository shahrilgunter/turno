import { Suspense } from "react";
import { getMyRole, listHostTeam, listMyInvites } from "@/lib/data";
import { acceptInviteAction } from "@/app/actions";
import { Button, EmptyState } from "@/components/ui";
import { InviteForm } from "./invite-form";

async function TeamContent() {
  const role = await getMyRole();

  if (role === "cleaner") {
    const invites = await listMyInvites();
    return (
      <section aria-labelledby="team-heading" className="flex flex-col gap-6">
        <h1 id="team-heading" className="text-xl font-bold">
          Invitations
        </h1>
        {invites.length === 0 ? (
          <EmptyState title="No invitations" body="A host can invite you with the email on your account." />
        ) : (
          <ul className="flex flex-col gap-3">
            {invites.map((invite) => (
              <li key={invite.id} className="flex items-center justify-between rounded-md border border-border bg-surface p-4">
                <span className="text-sm">A host invited you to their team.</span>
                <form action={acceptInviteAction.bind(null, invite.id)}>
                  <Button type="submit">Accept</Button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  const team = await listHostTeam();
  return (
    <section aria-labelledby="team-heading" className="flex flex-col gap-8">
      <h1 id="team-heading" className="text-xl font-bold">
        Team
      </h1>
      {team.length === 0 ? (
        <EmptyState title="No cleaners yet" body="Invite a cleaner by email. They accept from their account." />
      ) : (
        <ul className="flex flex-col gap-3">
          {team.map((member) => (
            <li key={member.id} className="flex items-center justify-between rounded-md border border-border bg-surface p-4">
              <span className="font-semibold">{member.name}</span>
              <span className="text-sm text-text-muted">{member.status === "active" ? "Active" : "Invited"}</span>
            </li>
          ))}
        </ul>
      )}
      <InviteForm />
    </section>
  );
}

export default function TeamPage() {
  return (
    <Suspense fallback={<p className="text-sm text-text-muted">Loading...</p>}>
      <TeamContent />
    </Suspense>
  );
}
