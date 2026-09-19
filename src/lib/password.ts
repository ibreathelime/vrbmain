import { z } from "zod";

// Strong password: 8+ chars, upper, lower, number, symbol.
export const strongPassword = z
  .string()
  .min(8, "At least 8 characters")
  .max(72, "Too long")
  .refine((p) => /[a-z]/.test(p), "Must include a lowercase letter")
  .refine((p) => /[A-Z]/.test(p), "Must include an uppercase letter")
  .refine((p) => /[0-9]/.test(p), "Must include a number")
  .refine((p) => /[^A-Za-z0-9]/.test(p), "Must include a symbol (!@#$…)");

export type PasswordStrength = {
  score: 0 | 1 | 2 | 3 | 4 | 5;
  label: "Too weak" | "Weak" | "Fair" | "Good" | "Strong" | "Excellent";
  checks: { length: boolean; lower: boolean; upper: boolean; number: boolean; symbol: boolean };
};

export function scorePassword(p: string): PasswordStrength {
  const checks = {
    length: p.length >= 8,
    lower: /[a-z]/.test(p),
    upper: /[A-Z]/.test(p),
    number: /[0-9]/.test(p),
    symbol: /[^A-Za-z0-9]/.test(p),
  };
  const passed = Object.values(checks).filter(Boolean).length;
  let score = passed as PasswordStrength["score"];
  if (passed === 5 && p.length >= 12) score = 5;
  const labels: PasswordStrength["label"][] = [
    "Too weak",
    "Weak",
    "Fair",
    "Good",
    "Strong",
    "Excellent",
  ];
  return { score, label: labels[score], checks };
}
