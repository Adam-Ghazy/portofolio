"use client";

import React, { useEffect, useRef, useState } from "react";
import { ImageOff } from "lucide-react";
import { SafeImage } from "@/components/ui/safe-image";
import type { JournalArticle, ProjectItem, ProjectMediaItem } from "./data";
import { JournalVisual, PortraitVisual } from "./Visuals";

export function isVideoUrl(url: string): boolean {
  return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url);
}

export function ProjectCoverMedia({ project }: { project: ProjectItem }) {
  const src = project.imageUrl?.trim() || "";
  const [videoFailedSrc, setVideoFailedSrc] = useState<string | null>(null);

  if (src && isVideoUrl(src) && videoFailedSrc !== src) {
    return (
      <video
        src={src}
        autoPlay
        muted
        loop
        playsInline
        onError={() => setVideoFailedSrc(src)}
        className="h-full w-full object-cover"
      />
    );
  }

  return (
    <SafeImage
      src={src && !isVideoUrl(src) ? src : ""}
      alt={project.title}
      className="h-full w-full object-cover"
      fallback={
        <div
          className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#121418]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 22% 20%, rgba(214,255,63,0.18), transparent 46%), radial-gradient(circle at 80% 85%, rgba(92,130,255,0.2), transparent 50%)",
          }}
        >
          <div className="flex h-32 w-48 flex-col items-center justify-center gap-3 rounded-2xl border border-white/15 bg-[#171a21]/95 text-white/70 shadow-xl sm:h-36 sm:w-56">
            <ImageOff aria-hidden="true" className="h-8 w-8" strokeWidth={1.3} />
            <span className="text-sm font-medium">No Image</span>
          </div>
        </div>
      }
    />
  );
}

export function NoteCoverMedia({ article }: { article: JournalArticle }) {
  return (
    <SafeImage
      src={article.imageUrl}
      alt={article.title}
      className="h-full w-full object-cover"
      fallback={<JournalVisual theme={article.visualTheme} />}
    />
  );
}

export function GalleryMediaAsset({
  item,
  fallbackAlt,
}: {
  item: ProjectMediaItem;
  fallbackAlt: string;
}) {
  const src = item.url?.trim() || "";
  const isVideo = item.media_type === "video" || isVideoUrl(src);
  const [videoFailedSrc, setVideoFailedSrc] = useState<string | null>(null);

  const fallback = (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 bg-[#ececec] p-6 text-center text-[#605f5f]">
      <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#0a0a0a]/10 bg-white text-[#8a8a8a]">
        <ImageOff className="h-5 w-5" strokeWidth={1.6} />
      </div>
      <p className="text-[13px] font-medium text-[#0a0a0a]">
        {item.caption || "Preview unavailable"}
      </p>
      <p className="font-mono text-[11px] text-[#8a8a8a]">media_not_found</p>
    </div>
  );

  if (!src) return fallback;

  if (isVideo) {
    if (videoFailedSrc === src) return fallback;
    return (
      <video
        src={src}
        controls
        playsInline
        onError={() => setVideoFailedSrc(src)}
        className="h-full w-full object-cover"
      />
    );
  }

  return (
    <SafeImage
      src={src}
      alt={item.caption || fallbackAlt}
      className="h-full w-full object-cover"
      fallback={fallback}
    />
  );
}

export function PortraitMedia({
  photoUrl,
  fullName,
  role,
  variant = "frame",
  className = "h-full w-full object-cover object-top",
  draggable,
  onFallbackChange,
}: {
  photoUrl?: string;
  fullName: string;
  role?: string;
  variant?: "frame" | "polaroid" | "fan";
  className?: string;
  draggable?: boolean;
  onFallbackChange?: (isFallback: boolean) => void;
}) {
  const normalizedSrc = photoUrl?.trim() || "";
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const isFallback = !normalizedSrc || failedSrc === normalizedSrc;

  useEffect(() => {
    if (!normalizedSrc) return;
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) {
      setFailedSrc(normalizedSrc);
    }
  }, [normalizedSrc]);

  useEffect(() => {
    onFallbackChange?.(isFallback);
  }, [isFallback, onFallbackChange]);

  if (isFallback) {
    return <PortraitVisual name={fullName} role={role} variant={variant} />;
  }

  if (variant === "polaroid") {
    return (
      <>
        <img
          ref={imgRef}
          src={normalizedSrc}
          alt={fullName}
          draggable={draggable}
          onError={() => setFailedSrc(normalizedSrc)}
          className={`${className} transition-[filter] duration-500 ease-out grayscale-[25%] contrast-[1.03] group-hover:grayscale-0 group-hover:contrast-100`}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#d6ff3f]/15 mix-blend-multiply transition-opacity duration-500 ease-out group-hover:opacity-0"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a0a0a]/12 via-transparent to-transparent transition-opacity duration-500 ease-out group-hover:opacity-0"
        />
      </>
    );
  }

  return (
    <img
      ref={imgRef}
      src={normalizedSrc}
      alt={fullName}
      draggable={draggable}
      onError={() => setFailedSrc(normalizedSrc)}
      className={className}
    />
  );
}
