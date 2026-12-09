"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Link2, Shield, UserMinus, X } from "lucide-react";
import {
  createStaffInvitationAction,
  revokeInvitationAction,
  updateMembershipAction,
  type BusinessFormState,
} from "@/lib/actions/business";
import {
  ROLE_DEFAULT_PERMISSIONS,
  type BusinessPermissions,
  type StaffRole,
} from "@/lib/types/domain";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";

export type StaffMemberRow = {
  id: string;
  user_id: string;
  role: StaffRole;
  status: string;
  permissions: BusinessPermissions;
  fullName: string;
  email: string;
};

export type StaffInviteRow = {
  id: string;
  email: string | null;
  role: StaffRole;
  expires_at: string;
  used_at: string | null;
  revoked_at: string | null;
};

const INITIAL_STATE: BusinessFormState = {};

const PERMISSION_LABELS: { key: keyof BusinessPermissions; label: string }[] = [
  { key: "can_manage_orders", label: "Manage orders" },
  { key: "can_confirm_payments", label: "Confirm cash payments" },
  { key: "can_manage_products", label: "Manage products" },
  { key: "can_manage_inventory", label: "Manage inventory" },
  { key: "can_manage_staff", label: "Manage staff" },
  { key: "can_view_reports", label: "View sales reports" },
  { key: "can_manage_promotions", label: "Manage promos & events" },
  { key: "can_manage_settings", label: "Manage shop settings" },
];

export function StaffManager({
  businessId,
  members,
  invitations,
}: {
  businessId: string;
  members: StaffMemberRow[];
  invitations: StaffInviteRow[];
}) {
  const router = useRouter();
  const [role, setRole] = useState<StaffRole>("barista");
  const [invitePerms, setInvitePerms] = useState<BusinessPermissions>(
    ROLE_DEFAULT_PERMISSIONS.barista
  );
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  const [state, action, invPending] = useActionState(
    createStaffInvitationAction.bind(null, businessId),
    INITIAL_STATE
  );

  function handleRoleChange(nextRole: StaffRole) {
    setRole(nextRole);
    setInvitePerms(ROLE_DEFAULT_PERMISSIONS[nextRole]);
  }

  function handleMembershipStatus(
    membershipId: string,
    status: "active" | "rejected" | "removed"
  ) {
    startTransition(async () => {
      await updateMembershipAction(businessId, membershipId, { status });
      router.refresh();
    });
  }

  function handleToggleMemberPerm(
    member: StaffMemberRow,
    permKey: keyof BusinessPermissions
  ) {
    startTransition(async () => {
      await updateMembershipAction(businessId, member.id, {
        permissions: {
          ...member.permissions,
          [permKey]: !member.permissions[permKey],
        },
      });
      router.refresh();
    });
  }

  function handleRevokeInvite(inviteId: string) {
    startTransition(async () => {
      await revokeInvitationAction(businessId, inviteId);
      router.refresh();
    });
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-4 p-6">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
              <Link2 className="h-4 w-4" />
              Generate Single-Use Invitation
            </div>
            <form action={action} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="inv-role" className="text-xs font-semibold">
                    Role
                  </label>
                  <Select
                    id="inv-role"
                    name="role"
                    value={role}
                    onChange={(e) => handleRoleChange(e.target.value as StaffRole)}
                  >
                    <option value="manager">Manager</option>
                    <option value="barista">Barista</option>
                    <option value="staff">Staff</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="inv-exp" className="text-xs font-semibold">
                    Expires in (hours)
                  </label>
                  <Input
                    id="inv-exp"
                    name="expiresHours"
                    type="number"
                    min="1"
                    max="168"
                    defaultValue="72"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="inv-email" className="text-xs font-semibold">
                  Restrict to email (optional)
                </label>
                <Input
                  id="inv-email"
                  name="email"
                  type="email"
                  placeholder="staff@example.com"
                />
              </div>

              <div className="grid gap-2 rounded-2xl border border-border-warm bg-background p-3.5 sm:grid-cols-2">
                {PERMISSION_LABELS.map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center gap-2 text-xs cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      name={item.key}
                      checked={invitePerms[item.key]}
                      onChange={(e) =>
                        setInvitePerms((prev) => ({
                          ...prev,
                          [item.key]: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-accent"
                    />
                    {item.label}
                  </label>
                ))}
              </div>

              {state.error ? (
                <p className="text-xs text-danger">{state.error}</p>
              ) : null}

              {state.inviteUrl ? (
                <div className="rounded-xl border border-matcha/30 bg-matcha-soft p-3 space-y-2">
                  <p className="text-xs font-semibold text-matcha">
                    {state.success}
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      readOnly
                      value={state.inviteUrl}
                      className="w-full rounded-lg border border-border-warm bg-surface px-2.5 py-1.5 font-mono text-[11px]"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        navigator.clipboard.writeText(state.inviteUrl!);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {copied ? "Copied" : "Copy"}
                    </Button>
                  </div>
                </div>
              ) : null}

              <Button type="submit" disabled={invPending}>
                {invPending ? "Creating link..." : "Generate Single-Use Invite"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4 p-6">
            <h2 className="font-display text-lg font-bold text-foreground">
              Issued Invitations ({invitations.length})
            </h2>
            {invitations.length === 0 ? (
              <p className="text-sm text-muted">No invitations generated yet.</p>
            ) : (
              <div className="space-y-2.5">
                {invitations.map((inv) => {
                  const statusLabel = inv.used_at
                    ? "Used"
                    : inv.revoked_at
                    ? "Revoked"
                    : new Date(inv.expires_at) <= new Date()
                    ? "Expired"
                    : "Active";

                  return (
                    <div
                      key={inv.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border-warm bg-background px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold capitalize text-foreground">
                          {inv.role} {inv.email ? `• ${inv.email}` : "• Any email"}
                        </p>
                        <p className="text-muted">
                          {statusLabel} • Expires{" "}
                          {new Date(inv.expires_at).toLocaleDateString()}
                        </p>
                      </div>
                      {statusLabel === "Active" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={pending}
                          onClick={() => handleRevokeInvite(inv.id)}
                        >
                          Revoke
                        </Button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Active & Pending Staff Members */}
      <Card>
        <CardContent className="space-y-4 p-6">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-accent" />
            <h2 className="font-display text-lg font-bold text-foreground">
              Staff Memberships &amp; Requests ({members.length})
            </h2>
          </div>

          {members.length === 0 ? (
            <p className="text-sm text-muted">
              No staff members or requests yet. Generate a single-use invite above to
              onboard team members.
            </p>
          ) : (
            <div className="space-y-4">
              {members.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-border-warm bg-background p-4 space-y-3"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-semibold text-foreground">
                        {m.fullName} ({m.email})
                      </p>
                      <p className="text-xs capitalize text-muted">
                        Role: {m.role} • Status: {m.status}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {m.status === "pending" ? (
                        <>
                          <Button
                            size="sm"
                            disabled={pending}
                            onClick={() => handleMembershipStatus(m.id, "active")}
                          >
                            <Check className="h-3.5 w-3.5" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={pending}
                            onClick={() => handleMembershipStatus(m.id, "rejected")}
                          >
                            <X className="h-3.5 w-3.5" />
                            Reject
                          </Button>
                        </>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={pending}
                          onClick={() => handleMembershipStatus(m.id, "removed")}
                          className="text-danger border-danger/30 hover:bg-danger-soft"
                        >
                          <UserMinus className="h-3.5 w-3.5" />
                          Remove
                        </Button>
                      )}
                    </div>
                  </div>

                  {m.status === "active" ? (
                    <div className="grid gap-2 border-t border-border-warm pt-3 sm:grid-cols-2 lg:grid-cols-4">
                      {PERMISSION_LABELS.map((item) => (
                        <label
                          key={item.key}
                          className="flex items-center gap-2 text-xs text-muted cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={m.permissions[item.key]}
                            disabled={pending}
                            onChange={() => handleToggleMemberPerm(m, item.key)}
                            className="h-4 w-4 accent-accent"
                          />
                          {item.label}
                        </label>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
