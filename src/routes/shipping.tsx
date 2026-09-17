import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { MobileShell } from "@/components/MobileShell";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PhoneInput, CountrySelect } from "@/components/PhoneInput";

export const Route = createFileRoute("/shipping")({
  head: () => ({
    meta: [
      { title: "Shipping — Vrbania" },
      { name: "description", content: "Add or update your shipping address." },
    ],
  }),
  component: ShippingPage,
});

const ADDR_KEY = "urbania.address.v1";

function ShippingPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: "", email: "", phone: "+234 ", street: "", city: "", state: "", country: "",
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(ADDR_KEY);
      if (raw) setForm({ ...form, ...JSON.parse(raw) });
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName || !form.email || !form.street || !form.city || !form.country) {
      toast.error("Please fill the required fields");
      return;
    }
    localStorage.setItem(ADDR_KEY, JSON.stringify(form));
    toast.success("Address saved");
    navigate({ to: "/checkout" });
  };

  return (
    <MobileShell showSearch={false} hideTabs>
      <div className="px-5 pt-4 pb-32">
        <div className="relative mb-6 flex items-center justify-center">
          <button onClick={() => history.back()} className="absolute left-0 p-1" aria-label="Back">
            <ArrowLeft className="size-6" strokeWidth={1.75} />
          </button>
          <h1 className="text-xl font-bold">Shipping</h1>
        </div>

        <form onSubmit={save} className="space-y-4">
          <Field label="Full Name" required value={form.fullName} onChange={(v) => setForm({ ...form, fullName: v })} placeholder="John Olsen-Smith" />
          <Field label="Email" required type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} placeholder="you@vrbania.com" />
          <div>
            <span className="mb-2 block text-sm font-bold text-[color:var(--color-heading)]">Phone Number*</span>
            <PhoneInput value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} required />
          </div>
          <Field label="Street Address" required value={form.street} onChange={(v) => setForm({ ...form, street: v })} placeholder="14, Jones Ave" />
          <Field label="City" required value={form.city} onChange={(v) => setForm({ ...form, city: v })} placeholder="Lagos" />
          <Field label="State" required value={form.state} onChange={(v) => setForm({ ...form, state: v })} placeholder="Lagos" />
          <div>
            <span className="mb-2 block text-sm font-bold text-[color:var(--color-heading)]">Country*</span>
            <CountrySelect value={form.country} onChange={(v) => setForm({ ...form, country: v })} required />
          </div>

          <div className="fixed bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 border-t border-border bg-background p-4">
            <button type="submit" className="block w-full rounded-full bg-primary py-4 text-center text-base font-semibold text-primary-foreground">
              Save Address
            </button>
          </div>
        </form>
      </div>
    </MobileShell>
  );
}

function Field({ label, value, onChange, placeholder, required, type = "text" }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; required?: boolean; type?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-bold text-[color:var(--color-heading)]">
        {label}{required && <span className="ml-0.5 text-red-500">*</span>}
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
