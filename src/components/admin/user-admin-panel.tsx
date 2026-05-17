"use client";

import {
  createUserWithProfile,
  deleteUser,
  resetUserPassword,
  updateUserProfile,
} from "@/app/(app)/admin/users/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { UserRole } from "@/lib/database.types";
import { useRouter } from "next/navigation";
import { useState } from "react";

type UserRow = {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  region_id: string | null;
  centre_id: string | null;
  is_active: boolean;
};

export function UserAdminPanel({
  users,
  regions,
  centres,
  adminConfigured,
}: {
  users: UserRow[];
  regions: { id: string; name: string; code: string }[];
  centres: { id: string; name: string; code: string; region_id: string }[];
  adminConfigured: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  if (!adminConfigured) {
    return (
      <Card className="border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Add <code className="rounded bg-amber-100 px-1">SUPABASE_SERVICE_ROLE_KEY</code> to{" "}
        <code className="rounded bg-amber-100 px-1">.env.local</code> (and Vercel) to create and
        manage users from this screen.
      </Card>
    );
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await createUserWithProfile(new FormData(e.currentTarget));
    setLoading(false);
    if (!res.ok) {
      setError(res.error ?? "Failed");
      return;
    }
    (e.target as HTMLFormElement).reset();
    router.refresh();
  }

  return (
    <div className="space-y-10">
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-slate-900">Create user</h2>
        <p className="mt-1 text-sm text-slate-500">
          UK, regional, site, or trustee (read-only governance) access.
        </p>
        <form onSubmit={handleCreate} className="mt-6 space-y-4 max-w-xl">
          <UserFields regions={regions} centres={centres} />
          <Input label="Temporary password" name="password" type="password" required minLength={8} />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button type="submit" disabled={loading}>
            {loading ? "Creating…" : "Create user"}
          </Button>
        </form>
      </Card>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Existing users ({users.length})</h2>
        <ul className="space-y-4">
          {users.map((u) => (
            <li key={u.id}>
              <Card className="p-5">
                {editingId === u.id ? (
                  <EditUserForm
                    user={u}
                    regions={regions}
                    centres={centres}
                    onCancel={() => setEditingId(null)}
                    onSaved={() => {
                      setEditingId(null);
                      router.refresh();
                    }}
                  />
                ) : (
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="font-semibold text-slate-900">{u.full_name}</p>
                      <p className="text-sm text-slate-500">{u.email}</p>
                      <p className="mt-1 text-xs font-medium uppercase tracking-wide text-brand-600">
                        {u.role.replace("_", " ")}
                        {!u.is_active && " · inactive"}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" variant="secondary" size="sm" onClick={() => setEditingId(u.id)}>
                        Edit
                      </Button>
                      <ResetPasswordButton userId={u.id} />
                      <DeleteUserButton userId={u.id} email={u.email} onDone={() => router.refresh()} />
                    </div>
                  </div>
                )}
              </Card>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function UserFields({
  regions,
  centres,
  prefix = "",
  defaults,
}: {
  regions: { id: string; name: string; code: string }[];
  centres: { id: string; name: string; code: string; region_id: string }[];
  prefix?: string;
  defaults?: Partial<UserRow>;
}) {
  const [role, setRole] = useState<UserRole>(defaults?.role ?? "site_manager");

  return (
    <>
      <Input label="Full name" name={`${prefix}full_name`} defaultValue={defaults?.full_name} required />
      <Input label="Email" name={`${prefix}email`} type="email" defaultValue={defaults?.email} required />
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-slate-700">Role</label>
        <select
          name={`${prefix}role`}
          className="input-field"
          value={role}
          onChange={(e) => setRole(e.target.value as UserRole)}
          required
        >
          <option value="uk_admin">UK Administrator</option>
          <option value="region_manager">Regional Manager</option>
          <option value="site_manager">Site Manager</option>
          <option value="trustee">Trustee (read-only)</option>
        </select>
      </div>
      {(role === "region_manager" || role === "site_manager") && (
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">Region</label>
          <select name={`${prefix}region_id`} className="input-field" defaultValue={defaults?.region_id ?? ""}>
            <option value="">—</option>
            {regions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
      )}
      {role === "site_manager" && (
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">Centre</label>
          <select name={`${prefix}centre_id`} className="input-field" defaultValue={defaults?.centre_id ?? ""} required>
            <option value="">Select centre…</option>
            {centres.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.code})
              </option>
            ))}
          </select>
        </div>
      )}
    </>
  );
}

function EditUserForm({
  user,
  regions,
  centres,
  onCancel,
  onSaved,
}: {
  user: UserRow;
  regions: { id: string; name: string; code: string }[];
  centres: { id: string; name: string; code: string; region_id: string }[];
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    fd.set("user_id", user.id);
    const res = await updateUserProfile(fd);
    setLoading(false);
    if (!res.ok) {
      setError(res.error ?? "Failed");
      return;
    }
    onSaved();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 max-w-xl">
      <input type="hidden" name="user_id" value={user.id} />
      <UserFields regions={regions} centres={centres} defaults={user} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="is_active" defaultChecked={user.is_active} />
        Active account
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" disabled={loading}>
          {loading ? "Saving…" : "Save changes"}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function ResetPasswordButton({ userId }: { userId: string }) {
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    const pwd = window.prompt("Enter new password (min 8 characters):");
    if (!pwd) return;
    setLoading(true);
    const res = await resetUserPassword(userId, pwd);
    setLoading(false);
    if (!res.ok) alert(res.error ?? "Failed to reset password");
    else alert("Password updated.");
  }

  return (
    <Button type="button" variant="secondary" size="sm" disabled={loading} onClick={handleClick}>
      Reset password
    </Button>
  );
}

function DeleteUserButton({
  userId,
  email,
  onDone,
}: {
  userId: string;
  email: string;
  onDone: () => void;
}) {
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    if (!window.confirm(`Delete user ${email}? This cannot be undone.`)) return;
    setLoading(true);
    const res = await deleteUser(userId);
    setLoading(false);
    if (!res.ok) alert(res.error ?? "Failed to delete");
    else onDone();
  }

  return (
    <Button type="button" variant="secondary" size="sm" disabled={loading} onClick={handleClick}>
      Delete
    </Button>
  );
}
