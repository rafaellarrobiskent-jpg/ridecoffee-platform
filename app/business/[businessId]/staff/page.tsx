import { Suspense } from "react";
import { requireBusinessAccess } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  ROLE_DEFAULT_PERMISSIONS,
  type BusinessPermissions,
  type StaffRole,
} from "@/lib/types/domain";
import {
  StaffManager,
  type StaffInviteRow,
  type StaffMemberRow,
} from "@/components/business/staff-manager";

async function StaffPageContent({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;
  await requireBusinessAccess(businessId, "can_manage_staff");
  const supabase = await createClient();

  const [{ data: rawMembers }, { data: invitations }] = await Promise.all([
    supabase
      .from("business_memberships")
      .select(
        "id, user_id, role, status, permissions, profile:profiles!business_memberships_user_id_fkey(full_name, email)"
      )
      .eq("business_id", businessId)
      .in("status", ["pending", "active"])
      .order("created_at", { ascending: false }),
    supabase
      .from("staff_invitations")
      .select("id, email, role, expires_at, used_at, revoked_at")
      .eq("business_id", businessId)
      .order("created_at", { ascending: false })
      .limit(15),
  ]);

  const members: StaffMemberRow[] = (rawMembers ?? []).map((m) => {
    const profile = Array.isArray(m.profile) ? m.profile[0] : m.profile;
    const role = m.role as StaffRole;
    const defaults = ROLE_DEFAULT_PERMISSIONS[role];
    const rawPerms = (m.permissions ?? {}) as Partial<BusinessPermissions>;

    return {
      id: m.id,
      user_id: m.user_id,
      role,
      status: m.status,
      fullName: profile?.full_name || "Team Member",
      email: profile?.email || "",
      permissions: { ...defaults, ...rawPerms },
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground">
          Staff &amp; Permissions
        </h1>
        <p className="text-sm text-muted">
          Create single-use invitation links, approve membership requests, and manage
          per-business staff permissions.
        </p>
      </div>

      <StaffManager
        businessId={businessId}
        members={members}
        invitations={(invitations ?? []) as StaffInviteRow[]}
      />
    </div>
  );
}

export default function BusinessStaffPage(props: {
  params: Promise<{ businessId: string }>;
}) {
  return (
    <Suspense
      fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface-muted" />}
    >
      <StaffPageContent params={props.params} />
    </Suspense>
  );
}
