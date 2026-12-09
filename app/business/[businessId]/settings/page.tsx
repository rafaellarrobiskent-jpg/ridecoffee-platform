import { Suspense } from "react";
import { requireBusinessAccess } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { SettingsManager } from "@/components/business/settings-manager";

async function SettingsPageContent({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;
  const access = await requireBusinessAccess(businessId, "can_manage_settings");
  const supabase = await createClient();

  const [{ data: transfers }, docsRes] = await Promise.all([
    access.isOwner
      ? supabase
          .from("business_ownership_transfers")
          .select("id, to_email, expires_at")
          .eq("business_id", businessId)
          .eq("status", "pending")
      : Promise.resolve({ data: [] }),
    access.isOwner
      ? supabase.storage.from("verification-documents").list(businessId)
      : Promise.resolve({ data: [] }),
  ]);

  const verificationDocs = await Promise.all(
    (docsRes.data ?? [])
      .filter((f) => f.name && !f.name.endsWith("/"))
      .map(async (f) => {
        const { data: signed } = await supabase.storage
          .from("verification-documents")
          .createSignedUrl(`${businessId}/${f.name}`, 300);
        return {
          name: f.name,
          signedUrl: signed?.signedUrl ?? null,
        };
      })
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground">
          Business Settings &amp; Lifecycle
        </h1>
        <p className="text-sm text-muted">
          Update storefront profile, media, hours, storefront availability, ownership
          transfer, or permanent closure.
        </p>
      </div>

      <SettingsManager
        business={access.business}
        isOwner={access.isOwner}
        pendingTransfers={transfers ?? []}
        verificationDocs={verificationDocs}
      />
    </div>
  );
}

export default function BusinessSettingsPage(props: {
  params: Promise<{ businessId: string }>;
}) {
  return (
    <Suspense
      fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface-muted" />}
    >
      <SettingsPageContent params={props.params} />
    </Suspense>
  );
}
