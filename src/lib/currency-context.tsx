import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

// Product prices in our seed/data are stored as USD numbers. We display in NGN by default.
// Users can flip to USD via the toggle. Rate is a sensible default for the MVP and can be
// swapped for a live FX feed later.
// Tuned so streetwear price units in data (e.g. 1390) render as ~₦185,000 in NGN
// and ~$120 in USD. Swap for a live FX feed later.
const USD_TO_NGN = 133;

type Currency = "NGN" | "USD";
type Ctx = {
  currency: Currency;
  setCurrency: (c: Currency) => void;
  format: (usdAmount: number) => string;
  rate: number;
};

const CurrencyCtx = createContext<Ctx | null>(null);

function detectDefault(): Currency {
  if (typeof window === "undefined") return "NGN";
  const saved = window.localStorage.getItem("urbania.currency") as Currency | null;
  if (saved === "NGN" || saved === "USD") return saved;
  // Detect via timezone / locale — anyone not obviously in the US/EU/UK defaults to NGN
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    if (/Africa\/Lagos|Africa\//.test(tz)) return "NGN";
    if (/America|Europe|Asia/.test(tz)) return "USD";
  } catch {
    /* ignore */
  }
  return "NGN";
}

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<Currency>("NGN");

  useEffect(() => {
    setCurrencyState(detectDefault());
  }, []);

  const setCurrency = (c: Currency) => {
    setCurrencyState(c);
    if (typeof window !== "undefined") window.localStorage.setItem("urbania.currency", c);
  };

  const format = (baseAmount: number) => {
    if (currency === "USD") {
      // Base unit ~= NGN/133 ≈ realistic USD streetwear price
      const usd = baseAmount / 12; // 1390 -> ~$116
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
      }).format(usd);
    }
    const ngn = Math.round(baseAmount * USD_TO_NGN);
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 0,
    }).format(ngn);
  };

  return (
    <CurrencyCtx.Provider value={{ currency, setCurrency, format, rate: USD_TO_NGN }}>
      {children}
    </CurrencyCtx.Provider>
  );
}

export function useCurrency() {
  const c = useContext(CurrencyCtx);
  if (!c) throw new Error("useCurrency must be used within CurrencyProvider");
  return c;
}
