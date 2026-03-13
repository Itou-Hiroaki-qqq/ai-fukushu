import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface CameraCaptureProps {
  onImagesReady: (files: File[]) => void;
  maxImages?: number;
}

function resizeImage(file: File, maxSize = 1200, quality = 0.75): Promise<File> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxSize || height > maxSize) {
        if (width > height) {
          height = (height / width) * maxSize;
          width = maxSize;
        } else {
          width = (width / height) * maxSize;
          height = maxSize;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          canvas.width = 0;
          canvas.height = 0;
          if (!blob) return reject(new Error("Canvas toBlob failed"));
          resolve(new File([blob], file.name, { type: "image/jpeg" }));
        },
        "image/jpeg",
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Image load failed"));
    };
    img.src = url;
  });
}

export default function CameraCapture({ onImagesReady, maxImages = 1 }: CameraCaptureProps) {
  const [images, setImages] = useState<{ file: File; preview: string }[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;

    const newImages: { file: File; preview: string }[] = [];
    for (const file of Array.from(files)) {
      if (images.length + newImages.length >= maxImages) break;
      const resized = await resizeImage(file);
      newImages.push({
        file: resized,
        preview: URL.createObjectURL(resized),
      });
    }
    setImages((prev) => [...prev, ...newImages]);
    if (maxImages === 1 && newImages.length > 0) {
      onImagesReady(newImages.map((img) => img.file));
      return;
    }
    if (inputRef.current) inputRef.current.value = "";
  };

  const removeImage = (index: number) => {
    setImages((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSubmit = () => {
    onImagesReady(images.map((img) => img.file));
  };

  return (
    <div className="flex flex-col gap-4">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />

      {images.length > 0 && (
        <div className="flex gap-3 overflow-x-auto pb-2 pt-3">
          {images.map((img, i) => (
            <div key={i} className="relative shrink-0">
              <img
                src={img.preview}
                alt={`ページ ${i + 1}`}
                className="h-32 w-24 rounded-lg border object-cover shadow-sm"
              />
              <button
                onClick={() => removeImage(i)}
                className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-xs text-white shadow"
              >
                ×
              </button>
              <Badge className="absolute bottom-1 left-1 text-[10px]">
                {i + 1}
              </Badge>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-3">
        {images.length < maxImages && (
          <Button
            variant="outline"
            className="h-14 border-2 border-dashed text-base"
            onClick={() => inputRef.current?.click()}
          >
            {images.length === 0 ? "📷 ページを撮影する" : "📷 もう1ページ撮影する"}
          </Button>
        )}

        {images.length > 0 && (
          <>
            <p className="text-center text-sm text-muted-foreground">
              {images.length}ページ撮影済み（最大{maxImages}ページ）
            </p>
            <Button className="h-14 text-base" onClick={handleSubmit}>
              これで復習をスタート！
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
