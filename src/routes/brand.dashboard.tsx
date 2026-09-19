import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMyBrand, registerBrand, getBrandStats } from "@/lib/brand.functions";
import { uploadImageAsset } from "@/lib/media.functions";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { toast } from "sonner";
import { Package, ShoppingBag, Banknote, CheckCircle2 } from "lucide-react";
import { uploadBrandLogo, getBrandUploadGuidance } from "@/lib/upload";
import { ImageCropUpload } from "@/components/ImageCropUpload";

export const Route = createFileRoute("/brand/dashboard")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/brand" });
  },
  component: DashboardPage,
});

function DashboardPage() {
  const fetchBrand = useServerFn(getMyBrand);
  const fetchStats = useServerFn(getBrandStats);
  const brandQ = useQuery({ queryKey: ["my-brand"], queryFn: () => fetchBrand() });
  const statsQ = useQuery({ queryKey: ["brand-stats"], queryFn: () => fetchStats() });

  if (brandQ.isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!brandQ.data?.brand) return <RegisterBrand />;

  const fmt = (c: number) => `₦${(c / 100).toLocaleString("en-NG", { minimumFractionDigits: 2 })}`;
  const s = statsQ.data;

  return (
    <div>
      <div className="mb-6 flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Brand</p>
          <h1 className="text-xl font-bold sm:text-2xl">{brandQ.data.brand.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">/{brandQ.data.brand.slug}</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[color:var(--color-success)]/12 px-3 py-1 text-xs font-semibold text-[color:var(--color-success)]">
          <CheckCircle2 className="size-3.5" /> Verified
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard
          icon={Banknote}
          label="Available payout"
          value={s ? fmt(s.available_cents) : "—"}
          hint="Ready to withdraw"
          href="/brand/payouts"
          accent
        />
        <StatCard
          icon={Package}
          label="Products"
          value={s ? String(s.product_count) : "—"}
          hint="Manage catalog"
          href="/brand/products"
        />
        <StatCard
          icon={ShoppingBag}
          label="Open orders"
          value={s ? String(s.open_items_count) : "—"}
          hint="Need fulfillment"
          href="/brand/orders"
        />
        <StatCard
          icon={CheckCircle2}
          label="All time"
          value={s ? String(s.order_items_count) : "—"}
          hint="Items sold"
        />
      </div>

      <div className="mt-8 rounded-2xl bg-surface p-6">
        <h2 className="text-base font-bold">Get paid</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-foreground">
          <li>
            Add products in{" "}
            <Link to="/brand/products" className="text-primary underline">
              Products
            </Link>
            .
          </li>
          <li>
            Fulfill orders in{" "}
            <Link to="/brand/orders" className="text-primary underline">
              Orders
            </Link>{" "}
            — mark items as ready, with rider, delivered.
          </li>
          <li>
            Add your Paystack bank account in{" "}
            <Link to="/brand/payouts" className="text-primary underline">
              Payouts
            </Link>{" "}
            and request a withdrawal.
          </li>
        </ol>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  href,
  accent,
}: {
  icon: typeof Package;
  label: string;
  value: string;
  hint: string;
  href?: "/brand/products" | "/brand/orders" | "/brand/payouts";
  accent?: boolean;
}) {
  const base = accent ? "bg-primary text-primary-foreground" : "bg-surface";
  const content = (
    <>
      <Icon className={`mb-2 size-5 ${accent ? "" : "text-primary"}`} />
      <p
        className={`text-xs uppercase tracking-wider ${accent ? "opacity-80" : "text-muted-foreground"}`}
      >
        {label}
      </p>
      <p className="text-2xl font-bold">{value}</p>
      <p className={`mt-1 text-xs ${accent ? "opacity-80" : "text-muted-foreground"}`}>{hint}</p>
    </>
  );
  return href ? (
    <Link to={href} className={`block rounded-2xl p-5 hover:opacity-90 ${base}`}>
      {content}
    </Link>
  ) : (
    <div className={`rounded-2xl p-5 ${base}`}>{content}</div>
  );
}

function RegisterBrand() {
  const register = useServerFn(registerBrand);
  const upload = useServerFn(uploadImageAsset);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", slug: "", description: "", logo_url: "" });
  const [uploading, setUploading] = useState(false);
  const [agreed, setAgreed] = useState(false);

  const mut = useMutation({
    mutationFn: (vars: typeof form) =>
      register({ data: { ...vars, logo_url: vars.logo_url || null } }),
    onSuccess: () => {
      toast.success("Brand created");
      qc.invalidateQueries({ queryKey: ["my-brand"] });
      navigate({ to: "/brand/products" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleLogo = async (file: File) => {
    setUploading(true);
    const id = toast.loading("Uploading logo…");
    try {
      const url = await uploadBrandLogo(file, upload);
      setForm((f) => ({ ...f, logo_url: url }));
      toast.success("Logo uploaded", { id });
    } catch (e) {
      toast.error((e as Error).message, { id });
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.logo_url) {
      toast.error("Please upload your brand logo");
      return;
    }
    if (!agreed) {
      toast.error("Please agree to the terms to continue");
      return;
    }
    mut.mutate(form);
  };

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold">Register your brand</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Tell us about your brand. Once approved, your products go live on Vrbania.
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <div>
          <p className="mb-1 text-sm font-semibold">Brand logo*</p>
          <ImageCropUpload
            label="Brand logo"
            value={form.logo_url}
            aspect={1}
            disabled={uploading}
            onUpload={async (file) => handleLogo(file as File)}
            onClear={() => setForm((f) => ({ ...f, logo_url: "" }))}
            helper={`Required. ${getBrandUploadGuidance("logo")}`}
          />
          <p className="mt-1 text-xs text-muted-foreground">
            Crop tightly so the mark reads clearly in brand directories and sticky headers.
          </p>
        </div>

        <Field
          label="Brand name"
          value={form.name}
          onChange={(v) =>
            setForm({
              ...form,
              name: v,
              slug:
                form.slug ||
                v
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/^-|-$/g, ""),
            })
          }
          placeholder="Daily Paper"
          required
        />
        <Field
          label="URL slug"
          value={form.slug}
          onChange={(v) => setForm({ ...form, slug: v })}
          placeholder="vrbania-originals"
          required
          hint="Lowercase letters, numbers, dashes only"
        />
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Description</span>
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={3}
            className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none"
          />
        </label>
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border bg-surface/60 p-4">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 size-4 shrink-0 accent-primary"
            required
          />
          <span className="text-xs leading-relaxed text-foreground/80">
            Product photos must follow the flat-lay or ghost-mannequin rule on a clean white
            background. Brand logos can be uploaded separately on a clean square background. By
            entering and registering your brand profile on Vrbania, you fully agree to our
            <strong> Terms &amp; Conditions</strong> and grant vrbania a royalty-free license to
            utilize your uploaded product media, logos, and digital imagery for platform marketing
            and promotional campaigns.
          </span>
        </label>

        <button
          disabled={mut.isPending || uploading || !agreed}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3.5 text-sm font-semibold text-primary-foreground disabled:opacity-60 press"
        >
          {mut.isPending ? "Creating…" : "Create brand"}
        </button>
      </form>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  required,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none"
      />
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </label>
  );
}
