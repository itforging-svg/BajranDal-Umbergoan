import React, { useEffect, useRef, useState } from "react";
import { Camera, RefreshCw, Trash2, Upload, X } from "lucide-react";

interface PhotoFieldProps {
  value: string | null;
  onChange: (dataUrl: string | null) => void;
  labelHi: string;
  labelEn: string;
  defaultFacing?: "user" | "environment";
  className?: string;
  compact?: boolean;
}

const MAX_IMAGE_DIM = 1000;

function compressCanvasToJpeg(
  source: HTMLVideoElement | HTMLImageElement,
  width: number,
  height: number,
  mirrorX = false,
): string {
  const scale = Math.min(1, MAX_IMAGE_DIM / Math.max(width, height));
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  if (mirrorX) {
    ctx.translate(targetW, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, 0, 0, targetW, targetH);
  return canvas.toDataURL("image/jpeg", 0.85);
}

export const PhotoField: React.FC<PhotoFieldProps> = ({
  value,
  onChange,
  labelHi,
  labelEn,
  defaultFacing = "user",
  className = "",
  compact = false,
}) => {
  const [cameraOpen, setCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<"user" | "environment">(
    defaultFacing,
  );
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [streaming, setStreaming] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCamInputRef = useRef<HTMLInputElement | null>(null);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setStreaming(false);
  };

  useEffect(() => {
    if (!cameraOpen) {
      stopStream();
      return;
    }

    let cancelled = false;
    setCameraError(null);

    const startCamera = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          "Live camera API is unavailable in this browser. Use the Mobile Camera button below.",
        );
        return;
      }

      try {
        stopStream();
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setStreaming(true);
        }
      } catch (err) {
        if (!cancelled) {
          setCameraError(
            err instanceof Error
              ? `Camera permission/error: ${err.message}`
              : "Could not access camera.",
          );
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [cameraOpen, facingMode]);

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const dataUrl = compressCanvasToJpeg(
      video,
      video.videoWidth,
      video.videoHeight,
      facingMode === "user",
    );
    if (dataUrl) {
      onChange(dataUrl);
    }
    setCameraOpen(false);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const img = new Image();
      img.onload = () => {
        const compressed = compressCanvasToJpeg(img, img.width, img.height);
        onChange(compressed || (reader.result as string));
      };
      img.onerror = () => onChange(reader.result as string);
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  return (
    <>
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden bg-white select-none ${className}`}
      >
        {value ? (
          <>
            <img
              src={value}
              alt={labelEn}
              crossOrigin={value.startsWith("http") ? "anonymous" : undefined}
              className="h-full w-full object-cover"
            />
            <div
              data-pdf-hide="true"
              className="no-print absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-black/65 p-1 opacity-100 sm:opacity-0 sm:hover:opacity-100 transition-opacity"
            >
              <button
                type="button"
                onClick={() => setCameraOpen(true)}
                title="Retake Live Photo"
                className="rounded bg-amber-500 p-1 text-white hover:bg-amber-600 cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Upload New Photo"
                className="rounded bg-sky-600 p-1 text-white hover:bg-sky-700 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChange(null)}
                title="Remove Photo"
                className="rounded bg-red-600 p-1 text-white hover:bg-red-700 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-1.5 text-center">
            <div className="text-[10px] font-semibold leading-tight text-stone-700">
              {labelHi}
            </div>
            <div className="text-[9px] leading-tight text-stone-500">
              {labelEn}
            </div>

            <div
              data-pdf-hide="true"
              className={`no-print mt-1.5 flex ${compact ? "flex-row gap-1" : "flex-col gap-1"} w-full px-1`}
            >
              <button
                type="button"
                onClick={() => setCameraOpen(true)}
                className="flex items-center justify-center gap-1 rounded bg-orange-600 px-1.5 py-1 text-[9px] font-semibold text-white hover:bg-orange-700 cursor-pointer"
              >
                <Camera className="h-3 w-3 shrink-0" />
                <span>Live Photo</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-1 rounded border border-stone-300 bg-stone-50 px-1.5 py-0.5 text-[9px] font-medium text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                <Upload className="h-2.5 w-2.5 shrink-0" />
                <span>Upload</span>
              </button>
            </div>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          className="hidden"
        />
        <input
          ref={nativeCamInputRef}
          type="file"
          accept="image/*"
          capture={defaultFacing}
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>

      {cameraOpen && (
        <div
          data-pdf-hide="true"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
              <div>
                <h3 className="text-sm font-bold text-stone-900">
                  {labelHi} / {labelEn}
                </h3>
                <p className="text-xs text-stone-500">
                  Take live photo or switch camera
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCameraOpen(false)}
                className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative aspect-[4/3] w-full bg-stone-950 flex items-center justify-center">
              {cameraError ? (
                <div className="p-4 text-center text-xs text-amber-200 space-y-3">
                  <p>{cameraError}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setCameraOpen(false);
                      nativeCamInputRef.current?.click();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-700 cursor-pointer"
                  >
                    <Camera className="h-4 w-4" />
                    Open Mobile Camera App
                  </button>
                </div>
              ) : (
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={`h-full w-full object-cover ${
                    facingMode === "user" ? "-scale-x-100" : ""
                  }`}
                />
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 bg-stone-50 px-4 py-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setFacingMode((prev) =>
                      prev === "user" ? "environment" : "user",
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Flip ({facingMode === "user" ? "Front" : "Back"})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCameraOpen(false);
                    nativeCamInputRef.current?.click();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100 cursor-pointer"
                >
                  Native Cam
                </button>
              </div>

              <button
                type="button"
                disabled={!streaming}
                onClick={handleCapture}
                className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs font-bold text-white hover:bg-orange-700 disabled:opacity-40 cursor-pointer"
              >
                <Camera className="h-4 w-4" />
                Capture Photo
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
