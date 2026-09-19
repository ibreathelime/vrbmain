import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { MobileShell } from "@/components/MobileShell";
import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { PhoneInput, CountrySelect } from "@/components/PhoneInput";
import { useAuth } from "@/lib/auth-context";

type Address = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  country: string;
  postalCode?: string;
};

export const Route = createFileRoute("/shipping")({
  head: () => ({
    meta: [
      { title: "Shipping — Vrbania" },
      { name: "description", content: "Add or update your shipping address." },
    ],
  }),
  component: ShippingPage,
});

const ADDR_KEY = "urbania.addresses.v1";
const SELECTED_ADDR_KEY = "urbania.selected-address.v1";
const CHECKOUT_ADDR_KEY = "urbania.address.v1";
const NIGERIAN_STATES = [
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Anambra",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Delta",
  "Ebonyi",
  "Edo",
  "Ekiti",
  "Enugu",
  "FCT - Abuja",
  "Gombe",
  "Imo",
  "Jigawa",
  "Kaduna",
  "Kano",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Lagos",
  "Nasarawa",
  "Niger",
  "Ogun",
  "Ondo",
  "Osun",
  "Oyo",
  "Plateau",
  "Rivers",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
];
const emptyForm = {
  fullName: "",
  email: "",
  phone: "+234 ",
  street: "",
  city: "",
  state: "",
  country: "Nigeria",
  postalCode: "",
};

const getDefaultForm = (
  user: {
    email?: string | null;
    user_metadata?: { full_name?: string | null; phone?: string | null };
  } | null,
) => ({
  ...emptyForm,
  fullName: user?.user_metadata?.full_name ?? "",
  email: user?.email ?? "",
  phone: user?.user_metadata?.phone ?? "+234 ",
  country: "Nigeria",
});

const sanitizeText = (value: string, max = 120) => value.replace(/[<>]/g, "").trim().slice(0, max);

function ShippingPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [form, setForm] = useState(() => getDefaultForm(user));

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate({ to: "/sign-in", search: { redirect: "/shipping" } });
      return;
    }

    try {
      const raw = localStorage.getItem(ADDR_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      const loaded = Array.isArray(parsed) ? parsed : [];
      setAddresses(loaded);
      const preferred = localStorage.getItem(SELECTED_ADDR_KEY);
      const active = loaded.find((a: Address) => a.id === preferred) ?? loaded[0] ?? null;
      setSelectedId(active?.id ?? null);
    } catch {
      setAddresses([]);
      setSelectedId(null);
    }
  }, [loading, navigate, user]);

  const selectedAddress = useMemo(
    () => addresses.find((address) => address.id === selectedId) ?? null,
    [addresses, selectedId],
  );

  const resetForm = () => {
    setEditingId(null);
    setShowNewAddress(false);
    setForm(getDefaultForm(user));
  };

  const persistSelectedAddress = (address: Address | null) => {
    if (address) {
      localStorage.setItem(CHECKOUT_ADDR_KEY, JSON.stringify(address));
      localStorage.setItem(SELECTED_ADDR_KEY, address.id);
    } else {
      localStorage.removeItem(CHECKOUT_ADDR_KEY);
      localStorage.removeItem(SELECTED_ADDR_KEY);
    }
  };

  const persistAddresses = (next: Address[]) => {
    setAddresses(next);
    localStorage.setItem(ADDR_KEY, JSON.stringify(next));
    if (next.length > 0) {
      const active = next.find((address) => address.id === selectedId) ?? next[0];
      setSelectedId(active.id);
      persistSelectedAddress(active);
    } else {
      setSelectedId(null);
      persistSelectedAddress(null);
    }
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();

    const fullName = sanitizeText(form.fullName || user?.user_metadata?.full_name || "", 80);
    const email = sanitizeText(form.email || user?.email || "", 120).toLowerCase();
    const phone = sanitizeText(form.phone || user?.user_metadata?.phone || "+234 ", 30);
    const street = sanitizeText(form.street, 120);
    const city = sanitizeText(form.city, 80);
    const state = sanitizeText(form.state, 80);
    const country = sanitizeText(form.country || "Nigeria", 80);
    const postalCode = sanitizeText(form.postalCode ?? "", 20);

    if (!street || !city || !state || !country) {
      toast.error("Please fill all required address fields");
      return;
    }

    if (!fullName || !email) {
      toast.error("Your profile details are missing. Please update your profile first.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Please enter a valid email address");
      return;
    }

    if (!/^(\+\d{1,4}\s*)?\d[\d\s()-]{6,}$/.test(phone)) {
      toast.error("Please enter a valid phone number");
      return;
    }

    const normalized: Address = {
      id:
        editingId ??
        (typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `addr-${Date.now()}`),
      fullName,
      email,
      phone,
      street,
      city,
      state,
      country,
      postalCode: postalCode || undefined,
    };

    const next = editingId
      ? addresses.map((address) => (address.id === editingId ? normalized : address))
      : [normalized, ...addresses];

    persistAddresses(next);
    setSelectedId(normalized.id);
    persistSelectedAddress(normalized);
    toast.success(editingId ? "Address updated" : "Address saved");
    setShowNewAddress(false);
    setEditingId(null);
    setForm(getDefaultForm(user));
    navigate({ to: "/checkout" });
  };

  const startEdit = (address: Address) => {
    setEditingId(address.id);
    setShowNewAddress(true);
    setForm({
      fullName: address.fullName,
      email: address.email,
      phone: address.phone,
      street: address.street,
      city: address.city,
      state: address.state,
      country: address.country || "Nigeria",
      postalCode: address.postalCode ?? "",
    });
  };

  const handleUseAddress = (address: Address) => {
    setSelectedId(address.id);
    persistSelectedAddress(address);
    navigate({ to: "/checkout" });
  };

  const removeAddress = (id: string) => {
    const next = addresses.filter((address) => address.id !== id);
    persistAddresses(next);
    if (selectedId === id) setSelectedId(next[0]?.id ?? null);
    toast.success("Address deleted");
  };

  return (
    <MobileShell showSearch={false} hideTabs>
      <div className="w-full px-5 pt-4 pb-32">
        <div className="sticky-page-header mb-6 flex items-center justify-center rounded-b-2xl px-1 py-2">
          <button onClick={() => history.back()} className="absolute left-0 p-1" aria-label="Back">
            <ArrowLeft className="size-6" strokeWidth={1.75} />
          </button>
          <h1 className="text-xl font-bold">Shipping</h1>
        </div>

        {!showNewAddress && !editingId && (
          <div className="mb-6 rounded-2xl border border-dashed border-border bg-surface p-4 text-center">
            <p className="text-sm text-muted-foreground">
              {addresses.length > 0
                ? "Add another delivery address to keep checkout fast."
                : "Save a delivery address so checkout can proceed without extra steps."}
            </p>
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setShowNewAddress(true);
                setForm(getDefaultForm(user));
              }}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              <Plus className="size-4" /> Add new address
            </button>
          </div>
        )}

        {addresses.length > 0 && (
          <div className="mb-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                Saved addresses
              </h2>
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setShowNewAddress(true);
                  setForm(getDefaultForm(user));
                }}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1.5 text-xs font-semibold text-foreground"
              >
                <Plus className="size-3.5" /> New
              </button>
            </div>
            {addresses.map((address) => (
              <div
                key={address.id}
                className={`rounded-2xl border p-3 ${selectedId === address.id ? "border-primary bg-primary/5" : "border-border bg-surface"}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-foreground">{address.fullName}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{address.street}</p>
                    <p className="text-xs text-muted-foreground">
                      {address.city}, {address.state}, {address.country}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">{address.email}</p>
                    <p className="text-xs text-muted-foreground">{address.phone}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => handleUseAddress(address)}
                      className="rounded-full border border-border bg-background px-2 py-1 text-[10px] font-semibold text-foreground"
                    >
                      Use
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(address)}
                      aria-label="Edit address"
                      className="rounded-full border border-border bg-background p-1.5 text-muted-foreground"
                    >
                      <Pencil className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeAddress(address.id)}
                      aria-label="Delete address"
                      className="rounded-full border border-border bg-background p-1.5 text-muted-foreground"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {(showNewAddress || editingId) && (
          <form onSubmit={save} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                {editingId ? "Edit address" : "Add new address"}
              </h2>
              {(showNewAddress || editingId) && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-primary underline"
                >
                  Cancel
                </button>
              )}
            </div>

            <div>
              <span className="mb-2 block text-sm font-bold text-[color:var(--color-heading)]">
                Country <span className="text-red-500">*</span>
              </span>
              <CountrySelect
                value={form.country}
                onChange={(v) =>
                  setForm({ ...form, country: v, state: v === "Nigeria" ? form.state : "" })
                }
                required
              />
            </div>
            <div>
              <span className="mb-2 block text-sm font-bold text-[color:var(--color-heading)]">
                State <span className="text-red-500">*</span>
              </span>
              <select
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                required
                className="w-full rounded-xl border border-input bg-background px-4 py-3.5 text-sm focus:border-primary focus:outline-none"
              >
                <option value="">Select state</option>
                {NIGERIAN_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </div>
            <Field
              label="City"
              required
              value={form.city}
              onChange={(v) => setForm({ ...form, city: v })}
              placeholder="Lagos"
            />
            <Field
              label="Street Address"
              required
              value={form.street}
              onChange={(v) => setForm({ ...form, street: v })}
              placeholder="14, Jones Ave"
            />
            <Field
              label="Full Name"
              value={form.fullName}
              onChange={(v) => setForm({ ...form, fullName: v })}
              placeholder="John Olsen-Smith"
            />
            <Field
              label="Email"
              type="email"
              value={form.email}
              onChange={(v) => setForm({ ...form, email: v })}
              placeholder="you@vrbania.com"
            />
            <div>
              <span className="mb-2 block text-sm font-bold text-[color:var(--color-heading)]">
                Phone Number <span className="text-red-500">*</span>
              </span>
              <PhoneInput
                value={form.phone}
                onChange={(v) => setForm({ ...form, phone: v })}
                required
              />
            </div>
            <Field
              label="Postal Code"
              value={form.postalCode ?? ""}
              onChange={(v) => setForm({ ...form, postalCode: v })}
              placeholder="100001"
            />

            <div className="fixed bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 border-t border-border bg-background p-4">
              <button
                type="submit"
                className="block w-full rounded-full bg-primary py-4 text-center text-base font-semibold text-primary-foreground"
              >
                {editingId ? "Save Changes" : "Save Address"}
              </button>
            </div>
          </form>
        )}
      </div>
    </MobileShell>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  required,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-bold text-[color:var(--color-heading)]">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-input bg-background px-4 py-3.5 text-sm text-foreground focus:border-primary focus:outline-none"
      />
    </label>
  );
}
