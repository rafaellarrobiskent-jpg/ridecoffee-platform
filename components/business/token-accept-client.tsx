"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import {
  acceptStaffInvitationAction,
  respondOwnershipTransferAction,
} from "@/lib/actions/business";
import { Button } from "@/components/ui/button";

export function InviteAcceptClient({ token }: { token: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleAccept() {
    setError(null);
    startTransition(async () => {
      const res = await acceptStaffInvitationAction(token);
      if (res.error) {
        setError(res.error);
      } else if (res.businessId) {
        router.push(`/business/${res.businessId}/orders`);
      } else {
        router.push("/business");
      }
    });
  }

  return (
    <div className="space-y-4">
      {error ? (
        <div className="flex items-start gap-2 rounded-xl border border-danger/25 bg-danger-soft p-3 text-xs text-danger">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}
      <Button onClick={handleAccept} disabled={pending} size="lg" className="w-full">
        <CheckCircle2 className="h-4 w-4" />
        {pending ? "Joining business..." : "Accept Staff Invitation"}
      </Button>
    </div>
  );
}

export function TransferRespondClient({ token }: { token: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [declined, setDeclined] = useState(false);

  function handleRespond(accept: boolean) {
    setError(null);
    startTransition(async () => {
      const res = await respondOwnershipTransferAction(token, accept);
      if (res.error) {
        setError(res.error);
      } else if (accept && res.businessId) {
        router.push(`/business/${res.businessId}/overview`);
      } else {
        setDeclined(true);
      }
    });
  }

  if (declined) {
    return (
      <p className="rounded-xl border border-border-warm bg-background p-4 text-sm text-muted">
        You declined this business ownership transfer.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {error ? (
        <div className="flex items-start gap-2 rounded-xl border border-danger/25 bg-danger-soft p-3 text-xs text-danger">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => handleRespond(true)} disabled={pending} size="lg">
          {pending ? "Processing..." : "Accept Business Ownership"}
        </Button>
        <Button
          variant="outline"
          onClick={() => handleRespond(false)}
          disabled={pending}
          size="lg"
        >
          Decline
        </Button>
      </div>
    </div>
  );
}
