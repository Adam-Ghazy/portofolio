"use client";

import React, { useEffect, useRef, useState } from "react";
import { ImageOff } from "lucide-react";
import { SafeImage } from "@/components/ui/safe-image";
import type { JournalArticle, ProjectItem, ProjectMediaItem } from "./data";
import { JournalVisual, PortraitVisual, ProjectVisual } from "./Visuals";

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
      fallback={<ProjectVisual type={project.visualType} />}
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
          className={className}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#d6ff3f] opacity-100 transition-opacity duration-500 ease-out group-hover:opacity-0"
        >
          <img
            src={normalizedSrc}
            alt=""
            draggable={false}
            onError={() => setFailedSrc(normalizedSrc)}
            className="h-full w-full object-cover object-top scale-110 grayscale brightness-125 contrast-110 mix-blend-multiply"
          />
        </div>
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
