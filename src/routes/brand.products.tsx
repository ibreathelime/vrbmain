import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listMyProducts, upsertProduct, deleteProduct, getMyBrand } from "@/lib/brand.functions";
import { uploadImageAsset } from "@/lib/media.functions";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, X } from "lucide-react";
import { uploadProductImage, getBrandUploadGuidance } from "@/lib/upload";
import { ImageCropUpload } from "@/components/ImageCropUpload";

export const Route = createFileRoute("/brand/products")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/brand" });
  },
  component: ProductsPage,
});

type ProductRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price_cents: number;
  currency: string;
  images: string[];
  sizes: string[];
  availability: "ready_to_ship" | "made_to_order";
  lead_time_days: number;
  deposit_percent: number;
  is_published: boolean;
  size_chart_url: string | null;
};

function ProductsPage() {
  const fetchBrand = useServerFn(getMyBrand);
  const fetchProducts = useServerFn(listMyProducts);
  const removeFn = useServerFn(deleteProduct);
  const qc = useQueryClient();
  const [editing, setEditing] = useState<ProductRow | "new" | null>(null);

  const brandQ = useQuery({ queryKey: ["my-brand"], queryFn: () => fetchBrand() });
  const productsQ = useQuery({ queryKey: ["my-products"], queryFn: () => fetchProducts() });

  const del = useMutation({
    mutationFn: (id: string) => removeFn({ data: { id } }),
    onSuccess: () => {
      toast.success("Deleted");
      qc.invalidateQueries({ queryKey: ["my-products"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (brandQ.isLoading || productsQ.isLoading)
    return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!brandQ.data?.brand) {
    return (
      <div className="rounded-2xl bg-surface p-6">
        <p className="text-sm">Register your brand first.</p>
        <Link
          to="/brand/dashboard"
          className="mt-3 inline-block text-sm font-semibold text-primary underline"
        >
          Go to dashboard →
        </Link>
      </div>
    );
  }

  const items = (productsQ.data?.products ?? []) as ProductRow[];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Products</h1>
        <button
          onClick={() => setEditing("new")}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          <Plus className="size-4" /> Add product
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl bg-surface p-10 text-center">
          <p className="text-sm text-muted-foreground">No products yet. Add your first piece.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left">
              <tr>
                <th className="px-4 py-3 font-semibold">Product</th>
                <th className="px-4 py-3 font-semibold">Availability</th>
                <th className="px-4 py-3 font-semibold">Price</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id} className="border-t border-border">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {p.images[0] && (
                        <img src={p.images[0]} alt="" className="size-10 rounded-lg object-cover" />
                      )}
                      <div>
                        <p className="font-semibold">{p.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {p.is_published ? "Published" : "Draft"}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {p.availability === "ready_to_ship"
                      ? "Ready to Ship"
                      : `Pre-order · ${p.lead_time_days}d`}
                  </td>
                  <td className="px-4 py-3">${(p.price_cents / 100).toFixed(2)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => setEditing(p)}
                      className="text-xs font-semibold text-primary underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        if (confirm("Delete this product?")) del.mutate(p.id);
                      }}
                      className="ml-3 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="inline size-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <ProductForm
          initial={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            qc.invalidateQueries({ queryKey: ["my-products"] });
          }}
        />
      )}
    </div>
  );
}

function ProductForm({
  initial,
  onClose,
  onSaved,
}: {
  initial: ProductRow | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const save = useServerFn(upsertProduct);
  const upload = useServerFn(uploadImageAsset);
  const [form, setForm] = useState({
    id: initial?.id ?? "",
    name: initial?.name ?? "",
    slug: initial?.slug ?? "",
    description: initial?.description ?? "",
    price_dollars: initial ? (initial.price_cents / 100).toFixed(2) : "",
    currency: initial?.currency ?? "USD",
    images: (initial?.images ?? []) as string[],
    sizes: initial?.sizes.join(", ") ?? "S, M, L, XL",
    availability: (initial?.availability ?? "ready_to_ship") as "ready_to_ship" | "made_to_order",
    lead_time_days: initial?.lead_time_days ?? 0,
    deposit_percent: initial?.deposit_percent ?? 50,
    is_published: initial?.is_published ?? true,
    size_chart_url: initial?.size_chart_url ?? "",
  });
  const [uploading, setUploading] = useState(false);
  const [uploadingChart, setUploadingChart] = useState(false);

  const filesToList = (files: File[]) => {
    const mapped = Object.assign([...files], {
      length: files.length,
      item: (index: number) => files[index] ?? null,
    });
    return mapped as unknown as FileList;
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const f of Array.from(files).slice(0, 8 - form.images.length)) {
        urls.push(await uploadProductImage(f, upload));
      }
      setForm((prev) => ({ ...prev, images: [...prev.images, ...urls].slice(0, 8) }));
      toast.success(`Uploaded ${urls.length} image${urls.length === 1 ? "" : "s"}`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const mut = useMutation({
    mutationFn: () =>
      save({
        data: {
          id: form.id || null,
          name: form.name.trim(),
          slug: form.slug.trim(),
          description: form.description.trim(),
          price_cents: Math.round(parseFloat(form.price_dollars || "0") * 100),
          currency: form.currency,
          images: form.images,
          sizes: form.sizes
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          availability: form.availability,
          lead_time_days: Number(form.lead_time_days) || 0,
          deposit_percent: Number(form.deposit_percent) || 0,
          is_published: form.is_published,
          size_chart_url: form.size_chart_url.trim() || null,
        },
      }),
    onSuccess: () => {
      toast.success(initial ? "Updated" : "Created");
      onSaved();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 p-4 sm:items-center">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-background p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">{initial ? "Edit product" : "Add product"}</h2>
          <button onClick={onClose}>
            <X className="size-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            mut.mutate();
          }}
          className="space-y-3"
        >
          <FormField
            label="Name"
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
                    .replace(/^-|-$/g, "")
                    .slice(0, 60),
              })
            }
            required
          />
          <FormField
            label="Slug"
            value={form.slug}
            onChange={(v) => setForm({ ...form, slug: v })}
            required
          />
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Description</span>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <FormField
              label="Price (USD)"
              value={form.price_dollars}
              onChange={(v) => setForm({ ...form, price_dollars: v })}
              required
            />
            <FormField
              label="Sizes (comma sep)"
              value={form.sizes}
              onChange={(v) => setForm({ ...form, sizes: v })}
              required
            />
          </div>
          <div>
            <ImageCropUpload
              label="Images* (2 to 8)"
              value={form.images}
              multiple
              aspect={1}
              disabled={uploading || form.images.length >= 8}
              onUpload={async (files) => {
                const nextFiles = Array.isArray(files) ? files : [files as File];
                await handleFiles(filesToList(nextFiles));
              }}
              helper={getBrandUploadGuidance("product")}
            />
            <div className="mt-3 grid grid-cols-4 gap-2">
              {form.images.map((url, i) => (
                <div key={url + i} className="relative">
                  <img src={url} alt="" className="aspect-square w-full rounded-lg object-cover" />
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, images: form.images.filter((_, j) => j !== i) })
                    }
                    className="absolute -right-1 -top-1 rounded-full bg-foreground p-1 text-background"
                  >
                    <X className="size-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1 block text-sm font-semibold">Availability</span>
            <div className="grid grid-cols-2 gap-2">
              {(["ready_to_ship", "made_to_order"] as const).map((opt) => (
                <button
                  type="button"
                  key={opt}
                  onClick={() => setForm({ ...form, availability: opt })}
                  className={`rounded-xl border px-3 py-3 text-xs font-semibold ${form.availability === opt ? "border-primary bg-primary/10 text-primary" : "border-border text-foreground"}`}
                >
                  {opt === "ready_to_ship" ? "Ready to Ship" : "Pre-order"}
                </button>
              ))}
            </div>
          </div>

          {form.availability === "made_to_order" && (
            <div className="grid grid-cols-2 gap-3">
              <FormField
                label="Lead time (days)"
                type="number"
                value={String(form.lead_time_days)}
                onChange={(v) => setForm({ ...form, lead_time_days: Number(v) || 0 })}
              />
              <FormField
                label="Deposit %"
                type="number"
                value={String(form.deposit_percent)}
                onChange={(v) => setForm({ ...form, deposit_percent: Number(v) || 0 })}
              />
            </div>
          )}

          <div>
            <ImageCropUpload
              label="Size chart (optional override)"
              value={form.size_chart_url}
              aspect={4 / 5}
              previewShape="wide"
              disabled={uploadingChart}
              onUpload={async (file) => {
                setUploadingChart(true);
                try {
                  const url = await uploadProductImage(file as File, upload);
                  setForm((prev) => ({ ...prev, size_chart_url: url }));
                  toast.success("Size chart uploaded");
                } catch (err) {
                  toast.error((err as Error).message);
                } finally {
                  setUploadingChart(false);
                }
              }}
              onClear={() => setForm({ ...form, size_chart_url: "" })}
              helper="Leave empty to use your brand-wide size chart from Storefront settings."
            />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.is_published}
              onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
            />
            Published (visible to shoppers)
          </label>

          <button
            disabled={mut.isPending}
            className="mt-2 w-full rounded-full bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {mut.isPending ? "Saving…" : "Save"}
          </button>
        </form>
      </div>
    </div>
  );
}

function FormField({
  label,
  value,
  onChange,
  required,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
      />
    </label>
  );
}
