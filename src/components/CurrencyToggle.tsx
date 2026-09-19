import { useCurrency } from "@/lib/currency-context";

export function CurrencyToggle({ className = "" }: { className?: string }) {
  const { currency, setCurrency } = useCurrency();
  return (
    <div
      className={`inline-flex items-center rounded-full border border-border bg-background p-0.5 text-xs font-semibold ${className}`}
    >
      {(["NGN", "USD"] as const).map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => setCurrency(c)}
          className={`rounded-full px-2.5 py-1 transition-all duration-200 active:scale-95 ${
            currency === c
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
          aria-pressed={currency === c}
        >
          {c === "NGN" ? "₦ NGN" : "$ USD"}
        </button>
      ))}
    </div>
  );
}
