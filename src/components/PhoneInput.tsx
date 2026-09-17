import { useMemo } from "react";

// Common dial codes — extend freely
export const DIAL_CODES = [
  { code: "+234", country: "NG", label: "🇳🇬 +234" },
  { code: "+1",   country: "US", label: "🇺🇸 +1" },
  { code: "+44",  country: "GB", label: "🇬🇧 +44" },
  { code: "+233", country: "GH", label: "🇬🇭 +233" },
  { code: "+254", country: "KE", label: "🇰🇪 +254" },
  { code: "+27",  country: "ZA", label: "🇿🇦 +27" },
  { code: "+971", country: "AE", label: "🇦🇪 +971" },
  { code: "+33",  country: "FR", label: "🇫🇷 +33" },
  { code: "+49",  country: "DE", label: "🇩🇪 +49" },
  { code: "+39",  country: "IT", label: "🇮🇹 +39" },
  { code: "+34",  country: "ES", label: "🇪🇸 +34" },
  { code: "+81",  country: "JP", label: "🇯🇵 +81" },
  { code: "+86",  country: "CN", label: "🇨🇳 +86" },
  { code: "+91",  country: "IN", label: "🇮🇳 +91" },
  { code: "+55",  country: "BR", label: "🇧🇷 +55" },
];

export function PhoneInput({
  value,
  onChange,
  required,
  placeholder = "812 345 6789",
}: {
  value: string;
  onChange: (full: string) => void;
  required?: boolean;
  placeholder?: string;
}) {
  // Split current value into dial code + rest
  const { dial, rest } = useMemo(() => {
    const m = value.match(/^(\+\d{1,4})\s*(.*)$/);
    if (m) return { dial: m[1], rest: m[2] };
    return { dial: "+234", rest: value };
  }, [value]);

  const update = (nextDial: string, nextRest: string) => {
    onChange(`${nextDial} ${nextRest}`.trim());
  };

  return (
    <div className="flex items-stretch gap-2">
      <select
        value={dial}
        onChange={(e) => update(e.target.value, rest)}
        className="rounded-xl border border-input bg-background px-3 py-3.5 text-sm font-medium focus:border-primary focus:outline-none"
        aria-label="Country code"
      >
        {DIAL_CODES.map((d) => (
          <option key={d.code + d.country} value={d.code}>
            {d.label}
          </option>
        ))}
      </select>
      <input
        type="tel"
        value={rest}
        onChange={(e) => update(dial, e.target.value)}
        placeholder={placeholder}
        required={required}
        autoComplete="tel-national"
        className="min-w-0 flex-1 rounded-xl border border-input bg-background px-4 py-3.5 text-sm focus:border-primary focus:outline-none"
      />
    </div>
  );
}

export const COUNTRIES = [
  "Nigeria", "Ghana", "Kenya", "South Africa", "United States",
  "United Kingdom", "Canada", "France", "Germany", "Italy", "Spain",
  "United Arab Emirates", "Japan", "China", "India", "Brazil",
];

export function CountrySelect({
  value,
  onChange,
  required,
}: {
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required={required}
      className="w-full rounded-xl border border-input bg-background px-4 py-3.5 text-sm focus:border-primary focus:outline-none"
    >
      <option value="">Select country</option>
      {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
    </select>
  );
}
