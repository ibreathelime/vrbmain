/**
 * Paystack Inline (v2) helper — loads the CDN script on demand and opens the
 * hosted popup checkout. Uses `VITE_PAYSTACK_PUBLIC_KEY` (a publishable pk_test_/pk_live_
 * key that is safe to ship in the browser bundle).
 */

const SRC = "https://js.paystack.co/v2/inline.js";

type PaystackHandle = {
  openIframe: () => void;
};

type PaystackConstructor = new (opts: {
  key: string;
  email: string;
  amount: number; // kobo
  currency?: string;
  ref?: string;
  metadata?: Record<string, unknown>;
  onSuccess?: (tx: { reference: string; status: string }) => void;
  onCancel?: () => void;
  onClose?: () => void;
}) => PaystackHandle;

declare global {
  interface Window {
    PaystackPop?: { setup?: unknown } & PaystackConstructor;
  }
}

function loadScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") return reject(new Error("No window"));
    if (window.PaystackPop) return resolve();
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SRC}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Paystack failed to load")));
      return;
    }
    const s = document.createElement("script");
    s.src = SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Paystack failed to load"));
    document.head.appendChild(s);
  });
}

// Paystack publishable keys (pk_test_… / pk_live_…) are safe to ship in the
// browser bundle. Paste your test key here to enable live sandbox charges.
export const PAYSTACK_PUBLIC_KEY_INLINE = "" as string;

export function getPaystackKey(): string | null {
  const fromEnv =
    (typeof import.meta !== "undefined" && import.meta.env?.VITE_PAYSTACK_PUBLIC_KEY) || null;
  const key = (fromEnv || PAYSTACK_PUBLIC_KEY_INLINE || "").trim();
  if (!key || !/^pk_(test|live)_/.test(key)) return null;
  return key;
}

export type PaystackChargeInput = {
  email: string;
  amountNaira: number;
  reference?: string;
  metadata?: Record<string, unknown>;
};

export function chargeWithPaystack(input: PaystackChargeInput): Promise<{
  reference: string;
  status: "success" | "cancelled";
}> {
  return new Promise((resolve, reject) => {
    void (async () => {
      const key = getPaystackKey();
      if (!key) {
        reject(
          new Error(
            "Paystack is not configured. Ask the site owner to add VITE_PAYSTACK_PUBLIC_KEY.",
          ),
        );
        return;
      }
      try {
        await loadScript();
      } catch (e) {
        reject(e as Error);
        return;
      }
      const Ctor = window.PaystackPop as unknown as PaystackConstructor | undefined;
      if (!Ctor) {
        reject(new Error("Paystack SDK unavailable"));
        return;
      }
      let settled = false;
      const handle = new Ctor({
        key,
        email: input.email,
        amount: Math.max(50, Math.round(input.amountNaira * 100)), // kobo
        currency: "NGN",
        ref: input.reference,
        metadata: input.metadata,
        onSuccess: (tx) => {
          if (settled) return;
          settled = true;
          resolve({ reference: tx.reference, status: "success" });
        },
        onCancel: () => {
          if (settled) return;
          settled = true;
          resolve({ reference: input.reference ?? "", status: "cancelled" });
        },
      });
      handle.openIframe();
    })();
  });
}

export function resumePaystackTransaction(
  accessCode: string,
  handlers?: {
    onSuccess?: (tx: { reference?: string; status?: string }) => void;
    onCancel?: () => void;
  },
): Promise<void> {
  return new Promise((resolve, reject) => {
    void (async () => {
      try {
        await loadScript();
      } catch (e) {
        reject(e as Error);
        return;
      }

      const PaystackPop = window.PaystackPop as Record<string, unknown> | undefined;
      if (!PaystackPop || typeof PaystackPop.resumeTransaction !== "function") {
        reject(new Error("Paystack resumeTransaction is unavailable"));
        return;
      }

      try {
        PaystackPop.resumeTransaction(accessCode, {
          onSuccess: (tx: { reference?: string; status?: string }) => {
            handlers?.onSuccess?.(tx);
            resolve();
          },
          onCancel: () => {
            handlers?.onCancel?.();
            resolve();
          },
        });
      } catch (error) {
        reject(error as Error);
      }
    })();
  });
}
