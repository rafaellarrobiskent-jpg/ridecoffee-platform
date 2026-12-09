import { Suspense } from "react";
import Link from "next/link";
import { UserCheck } from "lucide-react";
import { getAuthIdentity } from "@/lib/auth/session";
import { Card, CardContent } from "@/components/ui/card";
import { InviteAcceptClient } from "@/components/business/token-accept-client";

async function InviteBody({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const identity = await getAuthIdentity();

  return (
    <Card className="mx-auto max-w-md">
      <CardContent className="space-y-5 p-6 sm:p-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <UserCheck className="h-5 w-5" />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold text-foreground">
            Staff Invitation
          </h1>
          <p className="text-sm text-muted">
            Accept this single-use invitation to access the assigned coffee shop
            workspace.
          </p>
        </div>

        {identity ? (
          <InviteAcceptClient token={token} />
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-muted">
              Sign in or create a RideCoffee account to accept this invitation.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/login?next=${encodeURIComponent(`/invite/${token}`)}`}
                className="inline-flex h-10 items-center rounded-xl bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover"
              >
                Sign in to accept
              </Link>
              <Link
                href={`/register?next=${encodeURIComponent(`/invite/${token}`)}`}
                className="inline-flex h-10 items-center rounded-xl border border-border-warm bg-surface px-4 text-sm font-medium text-foreground hover:bg-surface-muted"
              >
                Register
              </Link>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function InvitePage(props: {
  params: Promise<{ token: string }>;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <Suspense
        fallback={
          <div className="mx-auto h-64 max-w-md animate-pulse rounded-2xl bg-surface-muted" />
        }
      >
        <InviteBody params={props.params} />
      </Suspense>
    </div>
  );
}
