import { useEffect, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { X } from "lucide-react";

const KEY = "vrbania.welcome.seen.v1";

export function WelcomeModal() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (pathname !== "/") return;
    try {
      if (sessionStorage.getItem(KEY)) return;
    } catch (error) {
      console.warn("Welcome modal storage unavailable", error);
    }
    setOpen(true);
  }, [pathname]);

  const dismiss = () => {
    try {
      sessionStorage.setItem(KEY, "1");
    } catch (error) {
      console.warn("Welcome modal storage unavailable", error);
    }
    setOpen(false);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-foreground/40 px-5 backdrop-blur-sm"
      onClick={dismiss}
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Vrbania"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-[min(100vw-2.5rem,26rem)] overflow-hidden rounded-3xl bg-background p-7 text-center shadow-2xl"
      >
        <button
          onClick={dismiss}
          aria-label="Close"
          className="absolute right-3 top-3 inline-flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-surface"
        >
          <X className="size-5" strokeWidth={2} />
        </button>

        <div className="mx-auto mb-4 mt-2 flex size-16 items-center justify-center rounded-2xl bg-foreground text-background">
          <span className="font-display text-2xl font-extrabold tracking-tight">V</span>
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-[color:var(--color-heading)]">
          Welcome to vrbania
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Verified streetwear, direct from your favourite brands.
        </p>

        <div className="mt-6 space-y-3">
          <button
            onClick={dismiss}
            className="block w-full rounded-full bg-primary py-3.5 text-sm font-semibold text-primary-foreground press"
          >
            Shop Streetwear
          </button>
          <button
            onClick={() => {
              dismiss();
              navigate({ to: "/brand" });
            }}
            className="block w-full rounded-full border-2 border-foreground py-3.5 text-sm font-semibold text-foreground press"
          >
            Sell on vrbania
          </button>
        </div>
      </div>
    </div>
  );
}
