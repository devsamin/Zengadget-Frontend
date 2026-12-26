"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Field } from "@/components/shared/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useAdminAction, useStaff } from "@/hooks/queries/use-admin";
import { useAuth } from "@/hooks/use-auth";
import { formatDate } from "@/lib/format";
import { adminInsights, type Staff, type StaffRole } from "@/services/api/admin";
import { type Column, DataTable } from "./data-table";
import { Load } from "./load";
import { FormDialog } from "./taxonomy-views";
import { SelectBox } from "./ui-kit";

const ROLES = [
  { value: "staff", label: "Staff" },
  { value: "manager", label: "Manager" },
  { value: "admin", label: "Admin" },
];

function InviteDialog({ onClose }: { onClose: () => void }) {
  const act = useAdminAction();
  const [draft, setDraft] = useState<{ email: string; name: string; role: StaffRole }>({ email: "", name: "", role: "staff" });
  return (
    <FormDialog
      title="Invite a team member"
      description="They receive an email code to set their password."
      submitLabel="Send invite"
      onClose={onClose}
      onSubmit={async () => {
        if (await act(() => adminInsights.inviteStaff(draft), "Invitation sent")) onClose();
      }}
    >
      <Field label="Name">{(p) => <Input {...p} required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />}</Field>
      <Field label="Email">{(p) => <Input {...p} required type="email" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />}</Field>
      <Field label="Role">{(p) => <SelectBox {...p} value={draft.role} onChange={(role) => setDraft({ ...draft, role: role as StaffRole })} options={ROLES} />}</Field>
    </FormDialog>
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
    { key: "login", header: "Last sign-in", sort: (s) => s.lastLogin ?? "", cell: (s) => (s.lastLogin ? formatDate(s.lastLogin) : "Never") },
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
  return <Load query={useStaff()}>{(staff) => <StaffTable staff={staff} />}</Load>;
}
