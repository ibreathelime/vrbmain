import { useCallback, useMemo, useRef, useState } from "react";
import Cropper from "react-easy-crop";
import { Camera, Check, Upload, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";

type Area = { x: number; y: number; width: number; height: number };

async function cropImage(file: File, area: Area) {
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(area.width));
    canvas.height = Math.max(1, Math.round(area.height));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not prepare cropper.");

    ctx.drawImage(
      image,
      area.x,
      area.y,
      area.width,
      area.height,
      0,
      0,
      canvas.width,
      canvas.height,
    );

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (value) => {
          if (value) resolve(value);
          else reject(new Error("Could not save cropped image."));
        },
        file.type || "image/jpeg",
        0.92,
      );
    });

    return new File([blob], file.name, { type: blob.type || file.type || "image/jpeg" });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function ImageCropUpload({
  label,
  value,
  onUpload,
  onClear,
  helper,
  accept = "image/*",
  aspect = 1,
  multiple = false,
  disabled = false,
  previewShape = "square",
}: {
  label: string;
  value?: string | string[];
  onUpload: (file: File | File[]) => Promise<void> | void;
  onClear?: () => void;
  helper?: string;
  accept?: string;
  aspect?: number;
  multiple?: boolean;
  disabled?: boolean;
  previewShape?: "square" | "wide";
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [sourceFiles, setSourceFiles] = useState<File[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  const previewList = useMemo(() => {
    if (Array.isArray(value)) return value;
    if (value) return [value];
    return [];
  }, [value]);

  const currentFile = sourceFiles[currentIndex] ?? null;
  const currentPreview = currentFile ? URL.createObjectURL(currentFile) : null;

  const resetPicker = useCallback(() => {
    setSourceFiles([]);
    setCurrentIndex(0);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
    if (inputRef.current) inputRef.current.value = "";
  }, []);

  const finishCrop = useCallback(async () => {
    if (!sourceFiles.length) return;
    if (!croppedAreaPixels) {
      toast.error("Adjust the crop before continuing.");
      return;
    }

    setBusy(true);
    try {
      const cropped = await cropImage(sourceFiles[currentIndex], croppedAreaPixels);
      if (currentIndex < sourceFiles.length - 1) {
        setSourceFiles((prev) => prev.map((file, idx) => (idx === currentIndex ? cropped : file)));
        setCurrentIndex((idx) => idx + 1);
        setCrop({ x: 0, y: 0 });
        setZoom(1);
        setCroppedAreaPixels(null);
        return;
      }

      const finalFiles = sourceFiles.map((file, idx) => (idx === currentIndex ? cropped : file));
      await onUpload(multiple ? finalFiles : finalFiles[0]);
      resetPicker();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  }, [croppedAreaPixels, currentIndex, multiple, onUpload, resetPicker, sourceFiles]);

  return (
    <div>
      <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <div className="rounded-2xl border border-dashed border-border bg-background p-3">
        <div className="flex items-center gap-3">
          <div
            className={`shrink-0 overflow-hidden rounded-xl bg-surface ${
              previewShape === "wide" ? "h-16 w-24" : "size-16"
            }`}
          >
            {previewList[0] ? (
              <img src={previewList[0]} alt={label} className="size-full object-cover" />
            ) : (
              <div className="flex size-full items-center justify-center text-muted-foreground">
                <Camera className="size-4" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground press">
              <Upload className="size-3.5" />
              {previewList[0] ? "Replace" : "Upload"}
              <input
                ref={inputRef}
                type="file"
                accept={accept}
                multiple={multiple}
                disabled={disabled || busy}
                className="hidden"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  if (!files.length) return;
                  setSourceFiles(files);
                  setCurrentIndex(0);
                  setCrop({ x: 0, y: 0 });
                  setZoom(1);
                }}
              />
            </label>
            {previewList[0] && onClear ? (
              <button
                type="button"
                onClick={onClear}
                className="ml-2 text-xs text-muted-foreground underline"
              >
                Remove
              </button>
            ) : null}
            {helper ? <p className="mt-2 text-xs text-muted-foreground">{helper}</p> : null}
          </div>
        </div>

        {multiple && previewList.length > 1 ? (
          <div className="mt-3 grid grid-cols-4 gap-2">
            {previewList.map((url, index) => (
              <img
                key={`${url}-${index}`}
                src={url}
                alt=""
                className="aspect-square w-full rounded-lg object-cover"
              />
            ))}
          </div>
        ) : null}
      </div>

      <Dialog
        open={Boolean(currentFile && currentPreview)}
        onOpenChange={(open) => !open && resetPicker()}
      >
        <DialogContent className="max-w-[420px] rounded-3xl border-border p-0 overflow-hidden">
          <DialogHeader className="px-5 pt-5">
            <DialogTitle className="text-base font-bold">Crop image</DialogTitle>
            <DialogDescription>
              Use the crop guides to frame your upload cleanly before it goes live.
            </DialogDescription>
          </DialogHeader>

          <div className="px-5 pb-5">
            <div className="relative mt-3 h-[320px] overflow-hidden rounded-2xl bg-foreground">
              {currentPreview ? (
                <Cropper
                  image={currentPreview}
                  crop={crop}
                  zoom={zoom}
                  aspect={aspect}
                  showGrid
                  objectFit="contain"
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onCropComplete={(_, pixels) => setCroppedAreaPixels(pixels as Area)}
                />
              ) : null}
            </div>

            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                <span>Zoom</span>
                <span>{zoom.toFixed(1)}×</span>
              </div>
              <input
                type="range"
                min={1}
                max={3}
                step={0.1}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-primary"
              />
            </div>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={resetPicker}
                className="flex-1 rounded-full border border-border py-3 text-sm font-semibold text-foreground"
              >
                <span className="inline-flex items-center gap-2">
                  <X className="size-4" /> Cancel
                </span>
              </button>
              <button
                type="button"
                onClick={finishCrop}
                disabled={busy}
                className="flex-1 rounded-full bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
              >
                <span className="inline-flex items-center gap-2">
                  <Check className="size-4" />
                  {busy
                    ? "Saving…"
                    : multiple && currentIndex < sourceFiles.length - 1
                      ? "Next image"
                      : "Use crop"}
                </span>
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
