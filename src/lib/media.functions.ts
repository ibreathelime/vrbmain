import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const uploadSchema = z.object({
  bucket: z.enum(["brand-assets", "product-images"]),
  purpose: z.enum(["brand", "product", "avatar"]),
  fileName: z.string().trim().min(1).max(255),
  contentType: z.string().trim().min(1).max(120),
  dataBase64: z.string().min(1),
});

function safeExtension(fileName: string, contentType: string) {
  const rawExt = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (["jpg", "jpeg", "png", "webp"].includes(rawExt)) return rawExt;
  if (contentType === "image/png") return "png";
  if (contentType === "image/webp") return "webp";
  return "jpg";
}

export const uploadImageAsset = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => uploadSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { userId } = context;

    if (!data.contentType.startsWith("image/")) {
      throw new Error("Upload a JPG, PNG, or WebP image file.");
    }

    const bytes = Buffer.from(data.dataBase64, "base64");
    if (bytes.byteLength > 10 * 1024 * 1024) {
      throw new Error("Image must be under 10MB.");
    }

    const ext = safeExtension(data.fileName, data.contentType);
    const folder = data.purpose === "avatar" ? `avatars/${userId}` : userId;
    const path = `${folder}/${crypto.randomUUID()}.${ext}`;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.storage.from(data.bucket).upload(path, bytes, {
      contentType: data.contentType,
      cacheControl: "31536000",
      upsert: false,
    });

    if (error) throw new Error(error.message);

    const { data: publicUrl } = supabaseAdmin.storage.from(data.bucket).getPublicUrl(path);
    return { url: publicUrl.publicUrl, path };
  });
