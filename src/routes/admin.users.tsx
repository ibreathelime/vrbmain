import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  adminListUsers,
  adminGrantRole,
  adminRevokeRole,
  adminGrantAdminByEmail,
  checkIsAdmin,
} from "@/lib/admin.functions";
import { toast } from "sonner";
import { Spinner } from "@/components/Spinner";
import { Plus, X, ShieldPlus } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/admin/users")({
  component: AdminUsers,
});

const ROLES = ["consumer", "brand_owner", "rider", "admin"] as const;
type Role = (typeof ROLES)[number];

function AdminUsers() {
  const fetchAdmin = useServerFn(checkIsAdmin);
  const fetchUsers = useServerFn(adminListUsers);
  const grant = useServerFn(adminGrantRole);
  const revoke = useServerFn(adminRevokeRole);
  const grantAdmin = useServerFn(adminGrantAdminByEmail);
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");

  const adminQ = useQuery({ queryKey: ["is-admin"], queryFn: () => fetchAdmin() });
  const usersQ = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => fetchUsers(),
    enabled: adminQ.data?.isAdmin === true,
  });

  const grantMut = useMutation({
    mutationFn: (vars: { user_id: string; role: Role }) => grant({ data: vars }),
    onSuccess: () => {
      toast.success("Role granted");
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const revokeMut = useMutation({
    mutationFn: (vars: { user_id: string; role: Role }) => revoke({ data: vars }),
    onSuccess: () => {
      toast.success("Role removed");
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const grantAdminMut = useMutation({
    mutationFn: (email: string) => grantAdmin({ data: { email } }),
    onSuccess: () => {
      toast.success("Super admin granted");
      setInviteEmail("");
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!adminQ.data?.isAdmin) {
    return <p className="text-sm text-muted-foreground">Admins only.</p>;
  }
  if (usersQ.isLoading)
    return (
      <p className="text-sm text-muted-foreground">
        <Spinner /> Loading users…
      </p>
    );

  const users = (usersQ.data?.users ?? []).filter((u) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (u.email ?? "").toLowerCase().includes(q) || (u.full_name ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Users & Roles</h1>
          <p className="text-xs text-muted-foreground">{users.length} accounts</p>
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search email or name…"
          className="w-full max-w-xs rounded-full border border-border bg-background px-4 py-2 text-sm focus:border-primary focus:outline-none"
        />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!inviteEmail.trim()) return;
          grantAdminMut.mutate(inviteEmail.trim());
        }}
        className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-dashed border-border bg-surface/60 p-3"
      >
        <ShieldPlus className="size-4 text-primary" />
        <p className="text-xs font-semibold text-foreground">Promote to Super Admin</p>
        <input
          type="email"
          value={inviteEmail}
          onChange={(e) => setInviteEmail(e.target.value)}
          placeholder="user@email.com"
          className="min-w-[200px] flex-1 rounded-full border border-border bg-background px-3 py-1.5 text-xs focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        />
        <button
          type="submit"
          disabled={grantAdminMut.isPending}
          className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground press disabled:opacity-60"
        >
          {grantAdminMut.isPending ? <Spinner /> : null} Grant admin
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-border bg-background">
        <table className="w-full text-sm">
          <thead className="bg-surface text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Roles</th>
              <th className="px-4 py-3 text-right">Manage</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.user_id} className="border-t border-border align-top">
                <td className="px-4 py-3">
                  <p className="font-semibold text-foreground">{u.full_name || "—"}</p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    {new Date(u.created_at).toLocaleDateString()}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {u.roles.length === 0 ? (
                      <span className="text-xs text-muted-foreground">No roles</span>
                    ) : (
                      u.roles.map((r) => (
                        <span
                          key={r}
                          className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-[11px] font-semibold"
                        >
                          {r}
                          <button
                            onClick={() =>
                              revokeMut.mutate({ user_id: u.user_id, role: r as Role })
                            }
                            aria-label={`Remove ${r}`}
                            className="rounded-full p-0.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <X className="size-3" />
                          </button>
                        </span>
                      ))
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1">
                    <select
                      onChange={(e) => {
                        if (!e.target.value) return;
                        grantMut.mutate({ user_id: u.user_id, role: e.target.value as Role });
                        e.target.value = "";
                      }}
                      className="rounded-full border border-border bg-background px-2 py-1 text-xs"
                      defaultValue=""
                    >
                      <option value="" disabled>
                        + Add role
                      </option>
                      {ROLES.filter((r) => !u.roles.includes(r)).map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No users found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="mt-4 flex items-center gap-1 text-xs text-muted-foreground">
        <Plus className="size-3" /> Use the dropdown to grant a role. Removing the last admin is
        blocked.
      </p>
    </div>
  );
}
