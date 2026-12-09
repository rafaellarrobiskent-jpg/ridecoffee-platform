import { Suspense } from "react";
import Link from "next/link";
import { Repeat } from "lucide-react";
import { getAuthIdentity } from "@/lib/auth/session";
import { Card, CardContent } from "@/components/ui/card";
import { TransferRespondClient } from "@/components/business/token-accept-client";

async function TransferBody({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const identity = await getAuthIdentity();

  return (
    <Card className="mx-auto max-w-lg">
      <CardContent className="space-y-5 p-6 sm:p-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <Repeat className="h-5 w-5" />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold text-foreground">
            Business Ownership Transfer
          </h1>
          <p className="text-sm text-muted">
            Review and accept this transfer to become the primary owner of this
            coffee shop.
          </p>
        </div>

        {identity ? (
          <TransferRespondClient token={token} />
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-muted">
              Sign in with the recipient email address to accept or decline this
              ownership transfer.
            </p>
            <Link
              href={`/login?next=${encodeURIComponent(`/transfer/${token}`)}`}
              className="inline-flex h-10 items-center rounded-xl bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover"
            >
              Sign in to respond
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function OwnershipTransferPage(props: {
  params: Promise<{ token: string }>;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <Suspense
        fallback={
          <div className="mx-auto h-64 max-w-lg animate-pulse rounded-2xl bg-surface-muted" />
        }
      >
        <TransferBody params={props.params} />
      </Suspense>
    </div>
  );
}
