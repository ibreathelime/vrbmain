type UploadBucket = "product-images" | "brand-assets";
type UploadPurpose = "brand" | "product" | "avatar";

type UploadRunner = (args: {
  data: {
    bucket: UploadBucket;
    purpose: UploadPurpose;
    fileName: string;
    contentType: string;
    dataBase64: string;
  };
}) => Promise<{ url: string; path: string }>;

async function fileToBase64(file: File) {
  const buffer = await file.arrayBuffer();
  let binary = "";
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

async function uploadTo(
  bucket: UploadBucket,
  file: File,
  purpose: UploadPurpose,
  upload: UploadRunner,
): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Upload a JPG, PNG, or WebP image file.");
  }

  const dataBase64 = await fileToBase64(file);
  const result = await upload({
    data: {
      bucket,
      purpose,
      fileName: file.name,
      contentType: file.type || "image/jpeg",
      dataBase64,
    },
  });

  return result.url;
}

/** Upload a product image (gallery photo). */
export async function uploadProductImage(file: File, upload: UploadRunner): Promise<string> {
  return uploadTo("product-images", file, "product", upload);
}

/** Upload a brand asset (logo, cover, size chart). */
export async function uploadBrandAsset(file: File, upload: UploadRunner): Promise<string> {
  return uploadTo("brand-assets", file, "brand", upload);
}

/** Upload a brand logo with separate handling from product imagery. */
export async function uploadBrandLogo(file: File, upload: UploadRunner): Promise<string> {
  return uploadTo("brand-assets", file, "brand", upload);
}

/** Upload a user avatar image. */
export async function uploadAvatarImage(file: File, upload: UploadRunner): Promise<string> {
  return uploadTo("brand-assets", file, "avatar", upload);
}

export function getBrandUploadGuidance(kind: "logo" | "product" | "size-chart" | "cover") {
  if (kind === "logo") {
    return "Use a square JPG, PNG, or WebP logo under 10MB on a clean or white background. Brand logos do not need the flat-lay or ghost-mannequin styling required for product photos.";
  }

  if (kind === "size-chart") {
    return "Upload a sharp JPG/PNG/WebP chart on a plain background so sizing text stays readable.";
  }

  if (kind === "cover") {
    return "Use a clean campaign or storefront image in JPG/PNG/WebP under 10MB on a tidy background.";
  }

  return "Upload at least 2 JPG/PNG/WebP product photos on a pure white background, showing different sides in flat-lay or ghost-mannequin style. Crop before saving so the garment fills the frame cleanly.";
}
