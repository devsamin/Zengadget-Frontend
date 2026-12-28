"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Field } from "@/components/shared/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useAdminAction, useStaff, useStaffInvitations } from "@/hooks/queries/use-admin";
import { useAuth } from "@/hooks/use-auth";
import { ApiError } from "@/lib/api/errors";
import { formatDate } from "@/lib/format";
import { adminInsights, type Staff, type StaffInvitation, type StaffRole } from "@/services/api/admin";
import { type Column, DataTable } from "./data-table";
import { combine, Load } from "./load";
import { FormDialog } from "./taxonomy-views";
import { Panel, SelectBox } from "./ui-kit";

const ROLES = [
  { value: "staff", label: "Staff" },
  { value: "manager", label: "Manager" },
  { value: "admin", label: "Admin" },
];
export const roleLabel = (role: StaffRole) => ROLES.find((r) => r.value === role)!.label;

/** Invites a new person, or offers a role to an existing customer (`customer`, or found by email). */
export function InviteDialog({ customer, onClose }: { customer?: { email: string; name: string }; onClose: () => void }) {
  const act = useAdminAction();
  const [draft, setDraft] = useState<{ email: string; name: string; role: StaffRole }>({ email: "", name: "", role: "staff", ...customer });
  // Set once the server says the email belongs to a customer: the admin confirms before we go on.
  const [found, setFound] = useState<string | null>(null);
  const promote = Boolean(customer || found);

  return (
    <FormDialog
      title={customer ? `Add ${customer.name} to the team` : "Invite a team member"}
      description="They receive an email with a code to accept and set their password."
      submitLabel={found ? "Invite this customer" : "Send invite"}
      onClose={onClose}
      onSubmit={async () => {
        let existing: string | null = null;
        const ok = await act(async () => {
          try {
            await adminInsights.inviteStaff({ ...draft, promoteCustomer: promote });
          } catch (error) {
            if (!(error instanceof ApiError && error.code === "customer_exists")) throw error;
            existing = error.message;
          }
        });
        if (existing) return setFound(existing);
        if (!ok) return;
        toast.success("Invitation sent");
        onClose();
      }}
    >
      {!customer && (
        <>
          <Field label="Name">{(p) => <Input {...p} required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />}</Field>
          <Field label="Email">
            {(p) => (
              <Input
                {...p}
                required
                type="email"
                value={draft.email}
                onChange={(e) => {
                  setDraft({ ...draft, email: e.target.value });
                  setFound(null);
                }}
              />
            )}
          </Field>
        </>
      )}
      <Field label="Role">{(p) => <SelectBox {...p} value={draft.role} onChange={(role) => setDraft({ ...draft, role: role as StaffRole })} options={ROLES} />}</Field>
      {promote && (
        <div role="status" className="rounded-xl bg-muted p-3 text-sm">
          {found && <p className="font-semibold">{found}</p>}
          <p className="text-muted-foreground">
            They keep their account, orders and details. The role starts when they accept with the code; they then set a new password and sign in again.
          </p>
        </div>
      )}
    </FormDialog>
  );
}

/** Customers who were offered a role. They are not staff until they accept. */
function PendingInvitations({ invitations }: { invitations: StaffInvitation[] }) {
  const act = useAdminAction();
  if (!invitations.length) return null;
  return (
    <Panel title="Waiting for an answer" description="Existing customers who have not accepted their invitation yet." className="mb-4">
      <ul className="divide-y">
        {invitations.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5 first:pt-0 last:pb-0">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{i.name || i.email}</span>
              <span className="text-xs break-all text-muted-foreground">
                {i.email} · {roleLabel(i.role)} · until {formatDate(i.expiresAt)}
              </span>
            </span>
            <Button variant="outline" size="sm" onClick={() => act(() => adminInsights.inviteStaff({ email: i.email, name: i.name || i.email, role: i.role, promoteCustomer: true }), "Invitation sent again")}>
              Send again
            </Button>
            <Button variant="ghost" size="sm" aria-label={`Cancel the invitation of ${i.name || i.email}`} onClick={() => act(() => adminInsights.cancelInvitation(i.id), "Invitation cancelled")}>
              Cancel
            </Button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function StaffTable({ staff }: { staff: Staff[] }) {
  const act = useAdminAction();
  const { user } = useAuth();
  const [inviting, setInviting] = useState(false);

  const columns: Column<Staff>[] = [
    {
      key: "name",
      header: "Person",
      sort: (s) => s.name,
      cell: (s) => (
        <span>
          <span className="block font-semibold">{s.name}</span>
          <span className="text-xs text-muted-foreground">{s.email}</span>
        </span>
      ),
    },
    {
      key: "role",
      header: "Role",
      sort: (s) => s.role,
      cell: (s) => (
        // Nobody may change their own role or deactivate themselves.
        <SelectBox
          aria-label={`Role of ${s.name}`}
          className="w-32"
          value={s.role}
          onChange={(role) => s.id !== user?.id && act(() => adminInsights.updateStaff(s.id, { role: role as StaffRole }), "Role updated")}
          options={s.id === user?.id ? ROLES.filter((r) => r.value === s.role) : ROLES}
        />
      ),
    },
    {
      key: "login",
      header: "Last sign-in",
      sort: (s) => s.lastLogin ?? "",
      cell: (s) =>
        s.isInvited && s.isActive ? (
          <span className="flex items-center gap-2 whitespace-nowrap">
            Invited
            <Button variant="outline" size="sm" aria-label={`Send the invitation of ${s.name} again`} onClick={() => act(() => adminInsights.inviteStaff({ email: s.email, name: s.name, role: s.role }), "Invitation sent again")}>
              Send again
            </Button>
          </span>
        ) : s.lastLogin ? (
          formatDate(s.lastLogin)
        ) : (
          "Never"
        ),
    },
    {
      key: "active",
      header: "Active",
      cell: (s) => (
        <Switch
          checked={s.isActive}
          disabled={s.id === user?.id}
          onCheckedChange={(on) =>
            act(() => (on ? adminInsights.updateStaff(s.id, { isActive: true }) : adminInsights.deactivateStaff(s.id)), on ? "Account enabled" : "Account disabled")
          }
          aria-label={`Account of ${s.name}`}
        />
      ),
    },
  ];

  return (
    <>
      <DataTable
        rows={staff}
        columns={columns}
        rowKey={(s) => s.id}
        searchText={(s) => `${s.name} ${s.email}`}
        searchPlaceholder="Search staff"
        toolbar={
          <Button className="h-10" onClick={() => setInviting(true)}>
            <Plus /> Invite
          </Button>
        }
      />
      {inviting && <InviteDialog onClose={() => setInviting(false)} />}
    </>
  );
}

export function StaffAdmin() {
  return (
    <Load query={combine(useStaff(), useStaffInvitations())}>
      {([staff, invitations]) => (
        <>
          <PendingInvitations invitations={invitations} />
          <StaffTable staff={staff} />
        </>
      )}
    </Load>
  );
}
