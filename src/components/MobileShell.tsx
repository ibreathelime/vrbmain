import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  MagnifyingGlass as Search,
  ShoppingBag,
  X,
  Check,
  ArrowLeft,
  SlidersHorizontal,
  ArrowsDownUp as ArrowUpDown,
  House,
  SquaresFour,
  UserCircle,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { useCart } from "@/lib/cart-context";
import { CurrencyToggle } from "@/components/CurrencyToggle";
import { useAuth } from "@/lib/auth-context";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { getMyProfile } from "@/lib/account.functions";
import { products } from "@/lib/data";
import { useEffect, useMemo, useRef, useState } from "react";

const tabs = [
  { to: "/", label: "Home", icon: House },
  { to: "/categories", label: "Categories", icon: SquaresFour },
  { to: "/bag", label: "Cart", icon: ShoppingBag },
  { to: "/account", label: "Account", icon: UserCircle },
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
  const showGreeting = pathname !== "/categories";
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
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const dragRef = useRef<{ startX: number; dx: number } | null>(null);
  const [dragX, setDragX] = useState(0);
  const [navHidden, setNavHidden] = useState(false);
  const pillKey = `${count}-${pathname}`;
  const showPill =
    count > 0 && pathname !== "/bag" && pathname !== "/checkout" && dismissedKey !== `${count}`;

  const searchResults = useMemo(() => {
    const needle = searchText.trim().toLowerCase();
    if (!needle) return products.slice(0, 6);
    return products.filter((product) =>
      `${product.name} ${product.brand}`.toLowerCase().includes(needle),
    );
  }, [searchText]);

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

  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;
    const updateNav = () => {
      frame = 0;
      const currentY = window.scrollY;
      const delta = currentY - lastY;
      if (currentY > 80 && delta > 8) setNavHidden(true);
      if (delta < -8 || currentY <= 80) setNavHidden(false);
      lastY = currentY;
    };
    const handleScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(updateNav);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const handleNavTap = (to: string) => {
    setNavFlashKey(to);
    if (to === "/bag") {
      setNavCartBounce(true);
      setNavCartBadge(true);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="relative mx-auto flex min-h-screen w-full flex-col bg-background">
        {showHeaderSearch && (
          <header
            className="fixed inset-x-0 top-0 z-40 border-b border-border bg-background/95 px-4 py-2.5 shadow-[0_8px_24px_-22px_rgba(15,23,42,0.18)] backdrop-blur-md"
            style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}
          >
            {showGreeting && (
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
            )}
            {!showGreeting && (
              <div className="flex items-center justify-end">
                <CurrencyToggle />
              </div>
            )}
            <div className={`${showGreeting ? "mt-1.5" : "mt-0"} flex items-center gap-3`}>
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="flex flex-1 items-center gap-3 rounded-2xl border border-border bg-background px-4 py-3 text-left shadow-[0_8px_24px_-20px_color-mix(in_oklab,var(--color-foreground)_30%,transparent)] press"
              >
                <Search className="size-4 text-muted-foreground" strokeWidth={1.75} />
                <span className="text-sm text-muted-foreground">
                  Search Products, Brands, Categories
                </span>
              </button>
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

        <main
          className={`animate-view-fade flex-1 ${showHeaderSearch ? "pt-[calc(7rem+env(safe-area-inset-top))]" : ""} ${hideTabs ? "" : "pb-32"}`}
        >
          {children}
        </main>

        {searchOpen && (
          <div
            className="fixed inset-0 z-[60] bg-foreground/35 backdrop-blur-[2px]"
            onClick={() => setSearchOpen(false)}
          >
            <div
              className="mx-auto flex h-full max-w-[430px] flex-col bg-background"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 border-b border-border bg-background px-4 py-3 pt-[max(0.8rem,env(safe-area-inset-top))]">
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="p-1"
                  aria-label="Back"
                >
                  <ArrowLeft className="size-6" strokeWidth={1.75} />
                </button>
                <div className="flex flex-1 items-center gap-3 rounded-2xl border border-border bg-background px-3 py-2.5">
                  <Search className="size-4 text-muted-foreground" strokeWidth={1.75} />
                  <input
                    autoFocus
                    value={searchText}
                    onChange={(event) => setSearchText(event.target.value)}
                    placeholder="Search products, brands"
                    className="w-full bg-transparent text-base focus:outline-none"
                    style={{ fontSize: "16px" }}
                    inputMode="search"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold press"
                >
                  <ArrowUpDown className="size-3.5" /> Sort
                </button>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold press"
                >
                  <SlidersHorizontal className="size-3.5" /> Filter
                </button>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto px-4 pb-6">
                {searchResults.length === 0 ? (
                  <p className="rounded-2xl bg-surface p-4 text-sm text-muted-foreground">
                    No items match your search.
                  </p>
                ) : (
                  searchResults.map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchText("");
                        navigate({ to: "/product/$id", params: { id: product.id } });
                      }}
                      className="flex w-full items-center gap-3 rounded-2xl border border-border bg-background p-3 text-left press"
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        className="size-16 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[color:var(--color-heading)]">
                          {product.name}
                        </p>
                        <p className="text-xs text-muted-foreground">{product.brand}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {!hideTabs && (
          <nav
            className={`fixed inset-x-4 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 mx-auto grid max-w-[430px] grid-cols-4 items-center rounded-[28px] border border-border bg-background/95 px-2 py-1.5 shadow-[0_16px_48px_-20px_color-mix(in_oklab,var(--color-foreground)_38%,transparent)] backdrop-blur-md transition-transform duration-300 ${
              navHidden ? "translate-y-[calc(100%+2rem)]" : "translate-y-0"
            }`}
          >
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
                      <Icon
                        className="size-5"
                        weight={active ? "fill" : "regular"}
                        aria-hidden="true"
                      />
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
