import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMyBrand, updateBrandProfile } from "@/lib/brand.functions";
import { uploadImageAsset } from "@/lib/media.functions";
import { supabase } from "@/integrations/supabase/client";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { uploadBrandAsset, uploadBrandLogo, getBrandUploadGuidance } from "@/lib/upload";
import { ImageCropUpload } from "@/components/ImageCropUpload";

export const Route = createFileRoute("/brand/settings")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/brand" });
  },
  component: SettingsPage,
});

function SettingsPage() {
  const fetchBrand = useServerFn(getMyBrand);
  const save = useServerFn(updateBrandProfile);
  const upload = useServerFn(uploadImageAsset);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["my-brand"], queryFn: () => fetchBrand() });
  const brand = q.data?.brand as
    | (NonNullable<typeof q.data>["brand"] & { size_chart_url?: string | null })
    | null;

  const [form, setForm] = useState({
    name: "",
    description: "",
    logo_url: "",
    cover_url: "",
    instagram_url: "",
    website_url: "",
    shipping_policy: "",
    return_policy: "",
    size_chart_url: "",
  });

  useEffect(() => {
    if (brand) {
      const b = brand;
      setForm({
        name: b.name ?? "",
        description: b.description ?? "",
        logo_url: b.logo_url ?? "",
        cover_url: b.cover_url ?? "",
        instagram_url: b.instagram_url ?? "",
        website_url: b.website_url ?? "",
        shipping_policy: b.shipping_policy ?? "",
        return_policy: b.return_policy ?? "",
        size_chart_url: b.size_chart_url ?? "",
      });
    }
  }, [brand]);

  const mut = useMutation({
    mutationFn: () =>
      save({
        data: {
          name: form.name.trim(),
          description: form.description.trim(),
          logo_url: form.logo_url.trim() || null,
          cover_url: form.cover_url.trim() || null,
          instagram_url: form.instagram_url.trim() || null,
          website_url: form.website_url.trim() || null,
          shipping_policy: form.shipping_policy.trim(),
          return_policy: form.return_policy.trim(),
          size_chart_url: form.size_chart_url.trim() || null,
        },
      }),
    onSuccess: () => {
      toast.success("Saved");
      qc.invalidateQueries({ queryKey: ["my-brand"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleUpload = async (field: "logo_url" | "cover_url" | "size_chart_url", file: File) => {
    try {
      const url =
        field === "logo_url"
          ? await uploadBrandLogo(file, upload)
          : await uploadBrandAsset(file, upload);
      setForm((f) => ({ ...f, [field]: url }));
      toast.success("Uploaded");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  if (q.isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!q.data?.brand) return <p className="text-sm">Register your brand first.</p>;

  return (
    <div className="max-w-2xl">
      <h1 className="mb-6 text-2xl font-bold">Storefront settings</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          mut.mutate();
        }}
        className="space-y-5"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <ImageCropUpload
            label="Logo"
            value={form.logo_url}
            aspect={1}
            onUpload={(f) => handleUpload("logo_url", f as File)}
            onClear={() => setForm({ ...form, logo_url: "" })}
            helper={getBrandUploadGuidance("logo")}
          />
          <ImageCropUpload
            label="Cover"
            value={form.cover_url}
            aspect={4 / 5}
            previewShape="wide"
            onUpload={(f) => handleUpload("cover_url", f as File)}
            onClear={() => setForm({ ...form, cover_url: "" })}
            helper={getBrandUploadGuidance("cover")}
          />
        </div>

        <Text
          label="Brand name"
          value={form.name}
          onChange={(v) => setForm({ ...form, name: v })}
          required
        />
        <Area
          label="Description"
          value={form.description}
          onChange={(v) => setForm({ ...form, description: v })}
          rows={3}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Text
            label="Instagram URL"
            value={form.instagram_url}
            onChange={(v) => setForm({ ...form, instagram_url: v })}
            placeholder="https://instagram.com/yourbrand"
          />
          <Text
            label="Website"
            value={form.website_url}
            onChange={(v) => setForm({ ...form, website_url: v })}
            placeholder="https://yourbrand.com"
          />
        </div>

        <Area
          label="Shipping policy"
          value={form.shipping_policy}
          onChange={(v) => setForm({ ...form, shipping_policy: v })}
          rows={4}
          placeholder="Lagos: 2–3 days. Outside Lagos: 4–7 days…"
        />
        <Area
          label="Return policy"
          value={form.return_policy}
          onChange={(v) => setForm({ ...form, return_policy: v })}
          rows={4}
          placeholder="Returns accepted within 7 days for ready-to-ship…"
        />

        <div>
          <ImageCropUpload
            label="Size chart (required for all wearable items)"
            value={form.size_chart_url}
            aspect={4 / 5}
            previewShape="wide"
            onUpload={(f) => handleUpload("size_chart_url", f as File)}
            onClear={() => setForm({ ...form, size_chart_url: "" })}
            helper={getBrandUploadGuidance("size-chart")}
          />
          <p className="mt-1 text-xs text-muted-foreground">
            Shown to shoppers when they tap “Fit Guide” on any product.{" "}
            {getBrandUploadGuidance("size-chart")} Individual products may override this with their
            own chart.
          </p>
        </div>

        <button
          disabled={mut.isPending}
          className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {mut.isPending ? "Saving…" : "Save changes"}
        </button>
      </form>
    </div>
  );
}

function Text({
  label,
  value,
  onChange,
  required,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        placeholder={placeholder}
        className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm focus:border-primary focus:outline-none"
      />
    </label>
  );
}
function Area({
  label,
  value,
  onChange,
  rows = 3,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm focus:border-primary focus:outline-none"
      />
    </label>
  );
}
