import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { uploadImageAsset } from "@/lib/media.functions";
import { uploadAvatarImage } from "@/lib/upload";
import { ImageCropUpload } from "./ImageCropUpload";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export function ProfileAvatarUpload({
  fullName,
  initialUrl,
  onUploaded,
}: {
  fullName?: string | null;
  initialUrl?: string | null;
  onUploaded?: (url: string) => void;
}) {
  const upload = useServerFn(uploadImageAsset);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialUrl ?? null);

  const initials =
    fullName
      ?.split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "U";

  return (
    <div className="rounded-2xl border border-border bg-surface/50 p-4">
      <div className="mb-4 flex items-center gap-3">
        <Avatar className="size-14 border border-border">
          {avatarUrl ? <AvatarImage src={avatarUrl} alt="Profile avatar" /> : null}
          <AvatarFallback className="bg-background text-sm font-semibold text-foreground">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div>
          <p className="text-sm font-semibold text-foreground">Profile photo</p>
          <p className="text-xs text-muted-foreground">
            Crop on upload so your face or logo sits cleanly in frame.
          </p>
        </div>
      </div>

      <ImageCropUpload
        label="Avatar"
        value={avatarUrl ?? undefined}
        aspect={1}
        onUpload={async (file) => {
          const url = await uploadAvatarImage(file as File, upload);
          await supabase.auth.updateUser({ data: { avatar_url: url } });
          setAvatarUrl(url);
          toast.success("Avatar uploaded");
          onUploaded?.(url);
        }}
        onClear={() => setAvatarUrl(null)}
        helper="Use a clear square image in JPG, PNG, or WebP under 10MB."
      />
    </div>
  );
}
