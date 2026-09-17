import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Home, LayoutGrid, User, Search, ShoppingBag, Plus, X } from "lucide-react";
import type { ReactNode } from "react";
import { useCart } from "@/lib/cart-context";
import { CurrencyToggle } from "@/components/CurrencyToggle";
import { useAuth } from "@/lib/auth-context";
import { useEffect, useRef, useState } from "react";


const tabs = [
  { to: "/", label: "Home", icon: Home },
  { to: "/categories", label: "Categories", icon: LayoutGrid },
  { to: "/bag", label: "Cart", icon: ShoppingBag },
  { to: "/account", label: "Account", icon: User },
];

export function MobileShell({
  children,
  showSearch = true,
  hideTabs = false,
}: {
  children: ReactNode;
  showSearch?: boolean;
  hideTabs?: boolean;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const { count } = useCart();
  const { user } = useAuth();
  const hideCartSearch = pathname.startsWith("/account") || pathname.startsWith("/bag");
  const showHeaderSearch = showSearch && !hideCartSearch;
  const firstName =
    (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0] ||
    user?.email?.split("@")[0] ||
    null;
  const [cartPulse, setCartPulse] = useState(false);
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const dragRef = useRef<{ startX: number; dx: number } | null>(null);
  const [dragX, setDragX] = useState(0);
  const pillKey = `${count}-${pathname}`;
  const showPill =
    count > 0 &&
    pathname !== "/bag" &&
    pathname !== "/checkout" &&
    dismissedKey !== `${count}`;

  useEffect(() => {
    if (!count) return;
    setCartPulse(true);
    setDismissedKey(null);
    const timer = window.setTimeout(() => setCartPulse(false), 240);
    return () => window.clearTimeout(timer);
  }, [count]);


  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="relative mx-auto flex min-h-screen max-w-[430px] flex-col bg-background">
        {showHeaderSearch && (
          <header className="fixed left-1/2 top-0 z-40 w-full max-w-[430px] -translate-x-1/2 flex-col gap-2 bg-background/95 px-5 py-3 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <p className="truncate text-sm font-semibold text-[color:var(--color-heading)]">
                {firstName ? (
                  <>
                    Hi, <span className="font-bold">{firstName}</span>
                  </>
                ) : (
                  "Welcome"
                )}
              </p>
              <CurrencyToggle />
            </div>
            <div className="mt-2 flex items-center gap-3">
              <Link
                to="/search"
                className="flex flex-1 items-center gap-3 rounded-2xl border border-border bg-background px-4 py-3 shadow-[0_8px_24px_-20px_color-mix(in_oklab,var(--color-foreground)_30%,transparent)] press"
              >
                <Search className="size-4 text-muted-foreground" strokeWidth={1.75} />
                <span className="text-sm text-muted-foreground">
                  Search Products, Brands, Categories
                </span>
              </Link>
              <Link
                to="/bag"
                className={`relative shrink-0 p-1.5 text-foreground press ${cartPulse ? "scale-110" : ""}`}
                aria-label="Cart"
              >
                <ShoppingBag className="size-6" strokeWidth={1.75} />
                <Plus
                  className="absolute -right-1.5 -top-1.5 size-3.5 rounded-full bg-background text-primary"
                  strokeWidth={2.5}
                />
                {count > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 min-w-[18px] rounded-full bg-primary px-1 py-0.5 text-center text-[10px] font-bold leading-none text-primary-foreground">
                    {count}
                  </span>
                )}
              </Link>
            </div>
          </header>
        )}

        <main className={`flex-1 ${showHeaderSearch ? "pt-28" : ""} ${hideTabs ? "" : "pb-24"}`}>
          {children}
        </main>

        {!hideTabs && (
          <nav className="fixed bottom-0 left-1/2 z-50 flex w-full max-w-[430px] -translate-x-1/2 items-center justify-between border-t border-border bg-background px-4 pb-6 pt-3">
            {tabs.map((t) => {
              const active = t.to === "/" ? pathname === "/" : pathname.startsWith(t.to);
              const Icon = t.icon;
              return (
                <Link
                  key={t.to}
                  to={t.to}
                  className={`flex flex-1 flex-col items-center gap-1 ${
                    active ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  <Icon className="size-6" strokeWidth={1.75} />
                  <span className="text-[11px] font-medium">{t.label}</span>
                </Link>
              );
            })}
          </nav>
        )}

        {showPill && (
          <div
            key={pillKey}
            className="pointer-events-none fixed inset-x-0 bottom-[92px] z-40 flex justify-center px-4"
          >
            <div
              className="pointer-events-auto w-full max-w-[398px] touch-pan-y select-none"
              style={{
                transform: `translateX(${dragX}px)`,
                opacity: 1 - Math.min(Math.abs(dragX) / 220, 0.85),
                transition: dragRef.current ? "none" : "transform 220ms ease, opacity 220ms ease",
              }}
              onTouchStart={(e) => {
                dragRef.current = { startX: e.touches[0].clientX, dx: 0 };
              }}
              onTouchMove={(e) => {
                if (!dragRef.current) return;
                const dx = e.touches[0].clientX - dragRef.current.startX;
                dragRef.current.dx = dx;
                setDragX(dx);
              }}
              onTouchEnd={() => {
                const dx = dragRef.current?.dx ?? 0;
                dragRef.current = null;
                if (Math.abs(dx) > 90) {
                  setDragX(dx > 0 ? 500 : -500);
                  window.setTimeout(() => { setDismissedKey(`${count}`); setDragX(0); }, 200);
                } else {
                  setDragX(0);
                }
              }}
            >
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-background/95 px-3 py-3 shadow-[0_18px_40px_-24px_color-mix(in_oklab,var(--color-foreground)_22%,transparent)] backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => navigate({ to: "/bag" })}
                  className="flex flex-1 items-center justify-between gap-3 text-left press"
                >
                  <div className="flex items-center gap-3">
                    <span className="relative inline-flex size-9 items-center justify-center rounded-xl bg-foreground text-background">
                      <ShoppingBag className="size-4" />
                      <span className="absolute -right-1 -top-1 min-w-[16px] rounded-full bg-primary px-1 text-center text-[10px] font-bold leading-[16px] text-primary-foreground">
                        {count}
                      </span>
                    </span>
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Cart updated</p>
                      <p className="text-sm font-semibold text-foreground">
                        {count} item{count > 1 ? "s" : ""} — tap to review
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">
                    Open
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="Dismiss"
                  onClick={(e) => { e.stopPropagation(); setDismissedKey(`${count}`); }}
                  className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-surface press"
                >
                  <X className="size-4" />
                </button>
              </div>
              <p className="mt-1 text-center text-[10px] uppercase tracking-wider text-muted-foreground/70">
                Swipe to dismiss
              </p>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
