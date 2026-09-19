import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  adminListOriginals,
  adminUpsertOriginal,
  adminDeleteOriginal,
  checkIsAdmin,
  type HouseCategory,
} from "@/lib/admin.functions";
import { uploadImageAsset } from "@/lib/media.functions";
import { uploadProductImage } from "@/lib/upload";
import { ImageCropUpload } from "@/components/ImageCropUpload";
import { toast } from "sonner";
import { Plus, Trash2, X, Sparkles } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/admin/originals")({
  component: AdminOriginals,
});

const CATS: { key: HouseCategory; label: string }[] = [
  { key: "office_wear", label: "Office Wear" },
  { key: "casuals", label: "Casuals" },
  { key: "sportswear", label: "Sportswear" },
  { key: "street_core", label: "Street-Core" },
];

type Row = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price_cents: number;
  currency: string;
  images: string[];
  sizes: string[];
  is_published: boolean;
  house_category: HouseCategory;
};

function AdminOriginals() {
  const adminQ = useQuery({ queryKey: ["is-admin"], queryFn: useServerFn(checkIsAdmin) });
  const listFn = useServerFn(adminListOriginals);
  const removeFn = useServerFn(adminDeleteOriginal);
  const qc = useQueryClient();
  const [filter, setFilter] = useState<HouseCategory | "all">("all");
  const [editing, setEditing] = useState<Row | "new" | null>(null);

  const itemsQ = useQuery({
    queryKey: ["admin-originals", filter],
    queryFn: () => listFn({ data: filter === "all" ? {} : { category: filter } }),
    enabled: adminQ.data?.isAdmin === true,
  });

  const del = useMutation({
    mutationFn: (id: string) => removeFn({ data: { id } }),
    onSuccess: () => {
      toast.success("Deleted");
      qc.invalidateQueries({ queryKey: ["admin-originals"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!adminQ.data?.isAdmin) return <p className="text-sm text-muted-foreground">Admins only.</p>;

  const items = (itemsQ.data?.products ?? []) as Row[];

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Sparkles className="size-5 text-primary" /> Vrbania Originals Studio
          </h1>
          <p className="text-xs text-muted-foreground">
            House-label inventory across all categories.
          </p>
        </div>
        <button
          onClick={() => setEditing("new")}
          className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-background press"
        >
          <Plus className="size-4" /> Add item
        </button>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        <Chip active={filter === "all"} onClick={() => setFilter("all")}>
          All
        </Chip>
        {CATS.map((c) => (
          <Chip key={c.key} active={filter === c.key} onClick={() => setFilter(c.key)}>
            {c.label}
          </Chip>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          No house-label items in this view yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <div
              key={p.id}
              className="overflow-hidden rounded-2xl border border-border bg-background"
            >
              {p.images[0] ? (
                <img src={p.images[0]} alt="" className="aspect-square w-full object-cover" />
              ) : (
                <div className="aspect-square w-full bg-surface" />
              )}
              <div className="p-3">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  {CATS.find((c) => c.key === p.house_category)?.label ?? "—"}
                </p>
                <p className="font-semibold leading-tight">{p.name}</p>
                <p className="mt-0.5 text-sm tabular-nums">
                  ₦{(p.price_cents / 100).toLocaleString()}
                </p>
                <div className="mt-3 flex items-center justify-between text-xs">
                  <button
                    onClick={() => setEditing(p)}
                    className="font-semibold text-primary underline"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      if (confirm("Delete this item?")) del.mutate(p.id);
                    }}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <OriginalForm
          initial={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            qc.invalidateQueries({ queryKey: ["admin-originals"] });
          }}
        />
      )}
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-xs font-semibold press ${
        active
          ? "bg-foreground text-background"
          : "border border-border bg-background text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function OriginalForm({
  initial,
  onClose,
  onSaved,
}: {
  initial: Row | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const save = useServerFn(adminUpsertOriginal);
  const upload = useServerFn(uploadImageAsset);
  const [form, setForm] = useState({
    id: initial?.id ?? "",
    name: initial?.name ?? "",
    slug: initial?.slug ?? "",
    description: initial?.description ?? "",
    price_naira: initial ? String(initial.price_cents / 100) : "",
    images: initial?.images ?? [],
    sizes: (initial?.sizes ?? ["S", "M", "L", "XL"]).join(", "),
    house_category: (initial?.house_category ?? "casuals") as HouseCategory,
    is_published: initial?.is_published ?? true,
  });

  const handleFiles = async (files: File[]) => {
    try {
      const urls: string[] = [];
      for (const f of files.slice(0, 8 - form.images.length)) {
        urls.push(await uploadProductImage(f, upload));
      }
      setForm((p) => ({ ...p, images: [...p.images, ...urls].slice(0, 8) }));
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const mut = useMutation({
    mutationFn: () =>
      save({
        data: {
          id: form.id || null,
          name: form.name.trim(),
          slug:
            form.slug.trim() ||
            form.name
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, ""),
          description: form.description.trim(),
          price_cents: Math.round(parseFloat(form.price_naira || "0") * 100),
          currency: "NGN",
          images: form.images,
          sizes: form.sizes
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          house_category: form.house_category,
          is_published: form.is_published,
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
          <h2 className="text-lg font-bold">{initial ? "Edit original" : "Add original"}</h2>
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
          <Field
            label="Name"
            value={form.name}
            onChange={(v) => setForm({ ...form, name: v })}
            required
          />
          <Field label="Slug" value={form.slug} onChange={(v) => setForm({ ...form, slug: v })} />

          <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Category
            </span>
            <div className="grid grid-cols-2 gap-2">
              {CATS.map((c) => (
                <button
                  type="button"
                  key={c.key}
                  onClick={() => setForm({ ...form, house_category: c.key })}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                    form.house_category === c.key
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </label>

          <Field
            label="Price (₦)"
            value={form.price_naira}
            onChange={(v) => setForm({ ...form, price_naira: v })}
            required
          />
          <Field
            label="Sizes (comma separated)"
            value={form.sizes}
            onChange={(v) => setForm({ ...form, sizes: v })}
            required
          />

          <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Description
            </span>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
            />
          </label>

          <ImageCropUpload
            label="Images"
            value={form.images}
            multiple
            aspect={1}
            onUpload={async (files) => handleFiles(Array.isArray(files) ? files : [files as File])}
            helper="Square JPG/PNG/WebP on a clean background. Up to 8 images."
          />
          {form.images.length > 0 && (
            <div className="grid grid-cols-4 gap-2">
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
          )}

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.is_published}
              onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
            />
            Published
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

function Field({
  label,
  value,
  onChange,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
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
        className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
      />
    </label>
  );
}
