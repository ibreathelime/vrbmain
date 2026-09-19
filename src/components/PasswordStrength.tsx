import { scorePassword } from "@/lib/password";
import { Check, X } from "lucide-react";

export function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;
  const s = scorePassword(password);
  const colors = [
    "bg-destructive",
    "bg-destructive",
    "bg-[color:var(--color-warning)]",
    "bg-[color:var(--color-warning)]",
    "bg-[color:var(--color-success)]",
    "bg-[color:var(--color-success)]",
  ];
  return (
    <div className="mt-2 space-y-2 animate-in fade-in slide-in-from-top-1 duration-200">
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i <= s.score ? colors[s.score] : "bg-border"}`}
          />
        ))}
      </div>
      <p className="text-xs font-medium text-muted-foreground">
        Strength: <span className="text-foreground">{s.label}</span>
      </p>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
        <Rule ok={s.checks.length} label="8+ characters" />
        <Rule ok={s.checks.upper} label="Uppercase" />
        <Rule ok={s.checks.lower} label="Lowercase" />
        <Rule ok={s.checks.number} label="Number" />
        <Rule ok={s.checks.symbol} label="Symbol" />
      </ul>
    </div>
  );
}

function Rule({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li
      className={`flex items-center gap-1 transition-colors ${ok ? "text-[color:var(--color-success)]" : ""}`}
    >
      {ok ? <Check className="size-3" /> : <X className="size-3" />} {label}
    </li>
  );
}
