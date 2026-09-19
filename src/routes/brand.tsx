import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import {
  LayoutDashboard,
  Package,
  LogOut,
  Store,
  ShoppingBag,
  Banknote,
  Settings,
  Menu,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/brand")({
  head: () => ({
    meta: [
      { title: "Brand Admin — Vrbania" },
      { name: "description", content: "Brand admin panel for verified Vrbania brands." },
    ],
  }),
  component: BrandLayout,
});

function BrandLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);

  // close drawer on route change
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const handleSignOut = async () => {
    await signOut();
    if (typeof window !== "undefined") sessionStorage.removeItem("vrbania.portal");
    try {
      sessionStorage.removeItem("vrbania.welcome.seen.v1");
    } catch (error) {
      console.warn("Welcome modal storage unavailable", error);
    }
    navigate({ to: "/" });
  };

  useEffect(() => {
    if (typeof window !== "undefined") sessionStorage.setItem("vrbania.portal", "brand");
  }, []);

  // Not authed → show outlet (login or register lives at /brand)
  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b border-border bg-background">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
            <Link to="/brand" className="flex items-center gap-2 text-base font-bold">
              <Store className="size-5 text-primary" /> Vrbania for Brands
            </Link>
            <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">
              ← Back to shop
            </Link>
          </div>
        </header>
        <Outlet />
      </div>
    );
  }

  const portalHint =
    typeof window !== "undefined" ? sessionStorage.getItem("vrbania.portal") : null;
  if (portalHint && portalHint !== "brand") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-5 py-10 text-center">
        <div className="max-w-sm rounded-2xl border border-border bg-surface p-6">
          <Store className="mx-auto mb-4 size-8 text-primary" />
          <h1 className="text-xl font-bold">Switch accounts first</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Sign out of your current session before opening the brand dashboard.
          </p>
          <button
            type="button"
            onClick={async () => {
              await signOut();
              sessionStorage.setItem("vrbania.portal", "brand");
              navigate({ to: "/brand" });
            }}
            className="mt-5 w-full rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground"
          >
            Sign out & continue
          </button>
        </div>
      </div>
    );
  }

  const nav = [
    { to: "/brand/dashboard" as const, label: "Dashboard", icon: LayoutDashboard },
    { to: "/brand/products" as const, label: "Products", icon: Package },
    { to: "/brand/orders" as const, label: "Orders", icon: ShoppingBag },
    { to: "/brand/payouts" as const, label: "Payouts", icon: Banknote },
    { to: "/brand/settings" as const, label: "Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-border bg-background/95 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            className="inline-flex size-9 items-center justify-center rounded-xl border border-border press"
          >
            <Menu className="size-5" />
          </button>
          <Link to="/brand/dashboard" className="flex items-center gap-2 text-sm font-bold">
            <Store className="size-4 text-primary" /> Vrbania for Brands
          </Link>
        </div>
        <span className="hidden truncate text-xs text-muted-foreground sm:inline">
          {user.email}
        </span>
      </header>

      {/* Overlay drawer */}
      {open && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-foreground/40 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute left-0 top-0 h-full w-72 max-w-[80vw] bg-background p-5 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Store className="size-4 text-primary" /> Brand Panel
              </div>
              <button
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="inline-flex size-8 items-center justify-center rounded-full border border-border press"
              >
                <X className="size-4" />
              </button>
            </div>
            <nav className="space-y-1">
              {nav.map((n) => {
                const active = pathname.startsWith(n.to);
                return (
                  <Link
                    key={n.to}
                    to={n.to}
                    className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium press ${
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground hover:bg-surface"
                    }`}
                  >
                    <n.icon className="size-4" /> {n.label}
                  </Link>
                );
              })}
            </nav>
            <div className="mt-6 border-t border-border pt-4">
              <p className="mb-2 truncate text-xs text-muted-foreground">{user.email}</p>
              <button
                onClick={handleSignOut}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-border px-3 py-2.5 text-sm font-semibold press"
              >
                <LogOut className="size-4" /> Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      <main className="mx-auto max-w-5xl px-5 py-6">
        <Outlet />
      </main>
    </div>
  );
}
