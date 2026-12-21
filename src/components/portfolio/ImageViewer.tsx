"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowRight, Maximize2, X } from "lucide-react";
import { useState } from "react";
import { SafeImage } from "@/components/ui/safe-image";

type ViewerImage = { url: string; alt: string; caption?: string };

export function ImageViewer({ images, index, children }: {
  images: ViewerImage[];
  index: number;
  children: React.ReactNode;
}) {
  const [active, setActive] = useState(index);
  const image = images[active];
  const move = (step: number) => setActive((current) => (current + step + images.length) % images.length);

  return (
    <Dialog.Root onOpenChange={(open) => { if (open) setActive(index); }}>
      <Dialog.Trigger asChild>
        <button type="button" aria-label={`Enlarge ${images[index].alt}`} className="group relative block h-full w-full cursor-zoom-in overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#d6ff3f]">
          {children}
          <span aria-hidden="true" className="absolute right-4 bottom-4 flex h-10 w-10 items-center justify-center rounded-full bg-[#0a0a0a] text-white transition-colors group-hover:bg-[#d6ff3f] group-hover:text-[#0a0a0a]"><Maximize2 className="h-4 w-4" /></span>
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[100] bg-[#0a0a0a]/90" />
        <Dialog.Content
          className="fixed inset-0 z-[101] flex flex-col bg-[#101010] p-4 text-white outline-none sm:p-7"
          onKeyDown={(event) => {
            if (images.length < 2) return;
            if (event.key === "ArrowLeft") { event.preventDefault(); move(-1); }
            if (event.key === "ArrowRight") { event.preventDefault(); move(1); }
          }}
        >
          <header className="flex shrink-0 items-center justify-between gap-4 border-b border-white/20 pb-4">
            <div className="min-w-0">
              <Dialog.Title className="truncate text-sm font-medium">{image.alt}</Dialog.Title>
              <Dialog.Description className="mt-1 text-xs text-white/65">{images.length > 1 ? `${active + 1} / ${images.length}` : "Image preview"}</Dialog.Description>
            </div>
            <Dialog.Close aria-label="Close image preview" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/30 transition-colors hover:bg-[#d6ff3f] hover:text-[#0a0a0a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d6ff3f]"><X className="h-5 w-5" /></Dialog.Close>
          </header>
          <div className="relative flex min-h-0 flex-1 items-center justify-center py-4 sm:py-6">
            <SafeImage src={image.url} alt={image.alt} className="max-h-full max-w-full object-contain" fallback={<p className="text-sm text-white/70">Image unavailable</p>} />
          </div>
          <footer className="flex min-h-12 shrink-0 items-center justify-between gap-4 border-t border-white/20 pt-4">
            <p className="min-w-0 text-sm text-white/75">{image.caption || "View in full"}</p>
            {images.length > 1 && <div className="flex shrink-0 gap-2">
              <button type="button" aria-label="Previous image" onClick={() => move(-1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 hover:bg-white hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d6ff3f]"><ArrowLeft className="h-5 w-5" /></button>
              <button type="button" aria-label="Next image" onClick={() => move(1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 hover:bg-white hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d6ff3f]"><ArrowRight className="h-5 w-5" /></button>
            </div>}
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
