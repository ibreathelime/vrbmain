import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MobileShell } from "@/components/MobileShell";
import { useAuth } from "@/lib/auth-context";
import { useEffect } from "react";
import {
  ChevronRight,
  Package,
  MapPin,
  LockKeyhole,
  UserRound,
  HelpCircle,
  LogOut,
  Store,
  Trash2,
} from "lucide-react";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "Account — Vrbania" },
      {
        name: "description",
        content: "Manage your Vrbania profile, addresses, password, and support settings.",
      },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const { user, signOut, loading } = useAuth();
  const navigate = useNavigate();
  const portalHint =
    typeof window !== "undefined" ? sessionStorage.getItem("vrbania.portal") : null;

  useEffect(() => {
    if (user) sessionStorage.setItem("vrbania.portal", "account");
  }, [user]);

  if (loading) {
    return (
      <MobileShell showSearch={false}>
        <div className="p-6 text-center text-sm text-muted-foreground">Loading…</div>
      </MobileShell>
    );
  }

  if (portalHint && portalHint !== "account") {
    return (
      <MobileShell showSearch={false}>
        <div className="px-5 py-10 text-center">
          <div className="rounded-2xl border border-border bg-surface p-6">
            <UserRound className="mx-auto mb-4 size-8 text-primary" />
            <h1 className="text-xl font-bold">Switch accounts first</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Sign out of your current session before opening the user account area.
            </p>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                navigate({ to: "/" });
              }}
              className="mt-5 w-full rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground"
            >
              Sign out & continue
            </button>
          </div>
        </div>
      </MobileShell>
    );
  }

  if (!user) {
    return (
      <MobileShell showSearch={false}>
        <div className="px-5 pt-5">
          <h1 className="mb-2 text-lg font-bold tracking-tight text-[color:var(--color-heading)]">
            Account
          </h1>
          <p className="mb-6 text-sm text-muted-foreground">
            Sign in to track orders, save items, and check out faster.
          </p>
          <Link
            to="/sign-in"
            className="block rounded-full bg-primary py-4 text-center text-base font-semibold text-primary-foreground"
          >
            Sign In
          </Link>
          <Link
            to="/sign-up"
            className="mt-3 block rounded-full border border-border py-4 text-center text-base font-semibold text-foreground"
          >
            Create Account
          </Link>
          <Link
            to="/brand"
            className="mt-6 flex items-center justify-center gap-2 text-sm font-medium text-muted-foreground"
          >
            <Store className="size-4" /> Are you a brand? Sign in here
          </Link>
        </div>
      </MobileShell>
    );
  }

  const name = (user.user_metadata?.full_name as string | undefined) ?? user.email ?? "Member";
  const items = [
    { icon: Package, label: "Orders & Tracking", href: "/orders" },
    { icon: UserRound, label: "Edit Profile", href: "/account/profile" },
    { icon: MapPin, label: "Addresses", href: "/shipping" },
    { icon: LockKeyhole, label: "Change Password", href: "/account/password" },
    { icon: HelpCircle, label: "Help & Support", href: "/help" },
    { icon: Trash2, label: "Delete Account", href: "/account/delete" },
  ];

  return (
    <MobileShell showSearch={false}>
      <div className="px-5">
        <h1 className="mb-5 text-lg font-bold tracking-tight text-[color:var(--color-heading)]">
          Account
        </h1>
        <div className="mb-6 rounded-2xl bg-surface p-5">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Signed in as</p>
          <p className="mt-1 text-lg font-bold text-[color:var(--color-heading)]">{name}</p>
          <p className="text-sm text-muted-foreground">{user.email}</p>
        </div>

        <div className="overflow-hidden rounded-2xl bg-surface">
          {items.map((it) => (
            <Link
              key={it.label}
              to={it.href as never}
              className="flex w-full items-center gap-3 border-b border-border px-5 py-4 text-left last:border-b-0"
            >
              <it.icon className="size-5 text-[color:var(--color-heading)]" strokeWidth={1.75} />
              <span className="flex-1 text-sm font-medium">{it.label}</span>
              <ChevronRight className="size-4 text-muted-foreground" />
            </Link>
          ))}
        </div>

        <button
          onClick={async () => {
            await signOut();
            navigate({ to: "/" });
          }}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-full border border-border py-4 text-sm font-semibold text-foreground"
        >
          <LogOut className="size-4" /> Sign Out
        </button>
      </div>
    </MobileShell>
  );
}
