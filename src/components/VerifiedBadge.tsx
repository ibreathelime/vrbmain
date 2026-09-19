import { Check } from "lucide-react";

export function VerifiedBadge({
  className = "",
  size = "sm",
}: {
  className?: string;
  size?: "xs" | "sm" | "md";
}) {
  const dims = size === "xs" ? "size-3" : size === "md" ? "size-4" : "size-3.5";
  const icon = size === "xs" ? "size-2" : size === "md" ? "size-3" : "size-2.5";
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[color:var(--color-success)] text-white ${dims} ${className}`}
      aria-label="Verified brand"
      title="Verified brand"
    >
      <Check className={icon} strokeWidth={3.5} />
    </span>
  );
}
