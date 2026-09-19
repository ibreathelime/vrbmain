import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Users,
  LogOut,
  Shield,
  Menu,
  X,
  Store,
  Sparkles,
  Banknote,
} from "lucide-react";

export const Route = createFileRoute("/admin")({
  component: AdminLayout,
});

const NAV: ReadonlyArray<{
  to: "/admin" | "/admin/brands" | "/admin/originals" | "/admin/escrow" | "/admin/users";
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
}> = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/admin/brands", label: "Brand Management", icon: Store },
  { to: "/admin/originals", label: "Originals Studio", icon: Sparkles },
  { to: "/admin/escrow", label: "Escrow & Payouts", icon: Banknote },
  { to: "/admin/users", label: "Users & Roles", icon: Users },
];

function AdminLayout() {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isLoginRoute = pathname === "/admin/login";
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user && !isLoginRoute) navigate({ to: "/admin/login" });
  }, [loading, user, navigate, isLoginRoute]);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (user && typeof window !== "undefined") sessionStorage.setItem("vrbania.portal", "admin");
  }, [user]);

  const portalHint =
    typeof window !== "undefined" ? sessionStorage.getItem("vrbania.portal") : null;
  if (portalHint && portalHint !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-5 py-10 text-center">
        <div className="max-w-sm rounded-2xl border border-border bg-surface p-6">
          <Shield className="mx-auto mb-4 size-8 text-primary" />
          <h1 className="text-xl font-bold">Switch accounts first</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Sign out of your current session before opening the super admin area.
          </p>
          <button
            type="button"
            onClick={async () => {
              await signOut();
              sessionStorage.setItem("vrbania.portal", "admin");
              navigate({ to: "/admin/login" });
            }}
            className="mt-5 w-full rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground"
          >
            Sign out & continue
          </button>
        </div>
      </div>
    );
  }

  if (isLoginRoute) return <Outlet />;
  if (loading) return <div className="p-8 text-sm text-muted-foreground">Loading…</div>;
  if (!user) return null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/95 px-4 py-3 backdrop-blur-md md:px-6">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setOpen(true)}
            aria-label="Open admin menu"
            className="inline-flex size-9 items-center justify-center rounded-xl border border-border press md:hidden"
          >
            <Menu className="size-4" />
          </button>
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-foreground text-background">
            <Shield className="size-4" />
          </span>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Vrbania</p>
            <p className="text-sm font-bold tracking-tight">Super Admin</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden truncate text-xs text-muted-foreground sm:inline">
            {user.email}
          </span>
          <button
            onClick={async () => {
              await signOut();
              sessionStorage.removeItem("vrbania.portal");
              navigate({ to: "/admin/login" });
            }}
            className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold press"
          >
            <LogOut className="size-3.5" /> Sign out
          </button>
        </div>
      </header>

      {open ? (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-foreground/40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-72 max-w-[85vw] bg-background p-5 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <p className="text-sm font-bold tracking-tight">Super Admin</p>
              <button
                onClick={() => setOpen(false)}
                aria-label="Close admin menu"
                className="inline-flex size-8 items-center justify-center rounded-full border border-border"
              >
                <X className="size-4" />
              </button>
            </div>
            <NavList pathname={pathname} />
          </div>
        </div>
      ) : null}

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 md:grid-cols-[230px_1fr] md:px-8">
        <nav className="hidden md:block">
          <NavList pathname={pathname} />
        </nav>
        <section className="min-w-0">
          <Outlet />
        </section>
      </div>
    </div>
  );
}

function NavList({ pathname }: { pathname: string }) {
  return (
    <div className="space-y-1">
      {NAV.map((it) => {
        const active = it.exact ? pathname === it.to : pathname.startsWith(it.to);
        const Icon = it.icon;
        return (
          <Link
            key={it.to}
            to={it.to}
            className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium press ${
              active
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:bg-surface hover:text-foreground"
            }`}
          >
            <Icon className="size-4" /> {it.label}
          </Link>
        );
      })}
    </div>
  );
}
