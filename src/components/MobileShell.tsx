import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Home, LayoutGrid, User, Search, ShoppingBag, X, Check } from "lucide-react";
import type { ReactNode } from "react";
import { useCart } from "@/lib/cart-context";
import { CurrencyToggle } from "@/components/CurrencyToggle";
import { useAuth } from "@/lib/auth-context";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { getMyProfile } from "@/lib/account.functions";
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
  const fetchProfile = useServerFn(getMyProfile);
  const profileQ = useQuery({
    queryKey: ["my-profile"],
    queryFn: () => fetchProfile(),
    enabled: !!user,
    staleTime: 30_000,
  });
  const hideCartSearch = pathname.startsWith("/account") || pathname.startsWith("/bag");
  const showHeaderSearch = showSearch && !hideCartSearch;
  const profileName =
    profileQ.data?.profile?.full_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email ||
    null;
  const firstName = profileName?.split(/\s+/)[0] || null;
  const [cartPulse, setCartPulse] = useState(false);
  const [navFlashKey, setNavFlashKey] = useState<string | null>(null);
  const [navCartBounce, setNavCartBounce] = useState(false);
  const [navCartBadge, setNavCartBadge] = useState(false);
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const dragRef = useRef<{ startX: number; dx: number } | null>(null);
  const [dragX, setDragX] = useState(0);
  const pillKey = `${count}-${pathname}`;
  const showPill =
    count > 0 && pathname !== "/bag" && pathname !== "/checkout" && dismissedKey !== `${count}`;

  useEffect(() => {
    if (!count) return;
    setCartPulse(true);
    setDismissedKey(null);
    const timer = window.setTimeout(() => setCartPulse(false), 240);
    return () => window.clearTimeout(timer);
  }, [count]);

  useEffect(() => {
    if (!navFlashKey) return;
    const timer = window.setTimeout(() => setNavFlashKey(null), 1500);
    return () => window.clearTimeout(timer);
  }, [navFlashKey]);

  useEffect(() => {
    if (!navCartBounce) return;
    const timer = window.setTimeout(() => setNavCartBounce(false), 420);
    return () => window.clearTimeout(timer);
  }, [navCartBounce]);

  useEffect(() => {
    if (!navCartBadge) return;
    const timer = window.setTimeout(() => setNavCartBadge(false), 1200);
    return () => window.clearTimeout(timer);
  }, [navCartBadge]);

  const handleNavTap = (to: string) => {
    setNavFlashKey(to);
    if (to === "/bag") {
      setNavCartBounce(true);
      setNavCartBadge(true);
    }
  };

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
                {count > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 min-w-[18px] rounded-full bg-primary px-1 py-0.5 text-center text-[10px] font-bold leading-none text-primary-foreground">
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
          <nav className="fixed bottom-0 left-1/2 z-50 grid w-full max-w-[430px] -translate-x-1/2 grid-cols-4 items-center border-t border-border bg-background px-2 pb-[max(env(safe-area-inset-bottom),1rem)] pt-2">
            {tabs.map((t) => {
              const active = t.to === "/" ? pathname === "/" : pathname.startsWith(t.to);
              const Icon = t.icon;
              const showCheck = navFlashKey === t.to;
              const badgeVisible = t.to === "/bag" && (count > 0 || navCartBadge);
              const iconClass = `relative flex items-center justify-center rounded-full transition-transform 0.25s cubic-bezier(0.25, 1, 0.5, 1), opacity 0.25s cubic-bezier(0.25, 1, 0.5, 1) ${
                active ? "text-primary" : "text-muted-foreground"
              } ${showCheck ? "nav-icon-confirm" : ""} ${t.to === "/bag" && navCartBounce ? "nav-cart-bounce" : ""}`;
              return (
                <Link
                  key={t.to}
                  to={t.to}
                  onClick={() => handleNavTap(t.to)}
                  className={`relative flex h-14 flex-col items-center justify-center gap-1 rounded-xl ${
                    active ? "text-primary" : "text-muted-foreground"
                  } press`}
                >
                  <span className={iconClass}>
                    {showCheck ? (
                      <Check className="size-5" strokeWidth={2.5} />
                    ) : (
                      <Icon className="size-5" strokeWidth={1.75} />
                    )}
                    {badgeVisible && (
                      <span className="nav-cart-badge nav-cart-badge--show">
                        {count > 0 ? count : "1"}
                      </span>
                    )}
                  </span>
                  <span
                    className={`text-[10px] font-medium leading-none transition-opacity 0.25s cubic-bezier(0.25, 1, 0.5, 1) ${active ? "opacity-100 text-primary" : "opacity-90"}`}
                  >
                    {t.label}
                  </span>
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
                  window.setTimeout(() => {
                    setDismissedKey(`${count}`);
                    setDragX(0);
                  }, 200);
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
                      <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                        Cart updated
                      </p>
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
                  onClick={(e) => {
                    e.stopPropagation();
                    setDismissedKey(`${count}`);
                  }}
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
