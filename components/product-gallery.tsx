"use client";

import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  ZoomIn,
  ZoomOut
} from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ProductImage } from "@/lib/types";

export function ProductGallery({ images }: { images: ProductImage[] }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewZoom, setPreviewZoom] = useState(1);
  const zoomImageRef = useRef<HTMLImageElement>(null);
  const previewImageRef = useRef<HTMLImageElement>(null);
  const selectedImage = images[selectedIndex];
  const hasMultipleImages = images.length > 1;

  function showPrevious() {
    setPreviewZoom(1);
    setSelectedIndex((current) => (current - 1 + images.length) % images.length);
  }

  function showNext() {
    setPreviewZoom(1);
    setSelectedIndex((current) => (current + 1) % images.length);
  }

  function changePreviewZoom(amount: number) {
    setPreviewZoom((current) =>
      Math.min(4, Math.max(1, Number((current + amount).toFixed(1))))
    );
  }

  function trackPreviewZoom(event: React.PointerEvent<HTMLDivElement>) {
    if (previewZoom === 1 || !previewImageRef.current) {
      return;
    }

    const bounds = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width) * 100;
    const y = ((event.clientY - bounds.top) / bounds.height) * 100;
    previewImageRef.current.style.transformOrigin = `${x}% ${y}%`;
  }

  function trackZoom(event: React.PointerEvent<HTMLButtonElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width) * 100;
    const y = ((event.clientY - bounds.top) / bounds.height) * 100;

    if (zoomImageRef.current) {
      zoomImageRef.current.style.transformOrigin = `${x}% ${y}%`;
    }
  }

  function resetZoom() {
    if (zoomImageRef.current) {
      zoomImageRef.current.style.transformOrigin = "center";
    }
  }

  useEffect(() => {
    if (!isPreviewOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsPreviewOpen(false);
      } else if (event.key === "ArrowLeft" && hasMultipleImages) {
        setPreviewZoom(1);
        setSelectedIndex((current) =>
          (current - 1 + images.length) % images.length
        );
      } else if (event.key === "ArrowRight" && hasMultipleImages) {
        setPreviewZoom(1);
        setSelectedIndex((current) => (current + 1) % images.length);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [hasMultipleImages, images.length, isPreviewOpen]);

  if (!selectedImage) {
    return null;
  }

  return (
    <div className="grid gap-3">
      <div className="surface overflow-hidden bg-white">
        <button
          type="button"
          className="group relative block w-full cursor-zoom-in overflow-hidden focus-ring"
          onClick={() => {
            setPreviewZoom(1);
            setIsPreviewOpen(true);
          }}
          onPointerMove={trackZoom}
          onPointerLeave={resetZoom}
          aria-label={`Open full-screen preview of ${selectedImage.alt}`}
        >
          <Image
            ref={zoomImageRef}
            src={selectedImage.url}
            alt={selectedImage.alt}
            width={900}
            height={900}
            unoptimized
            className="aspect-square w-full object-contain p-3 transition-transform duration-300 ease-out motion-reduce:transition-none group-hover:scale-[2]"
          />
          <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-2 rounded-full bg-ink/80 px-3 py-2 text-xs font-semibold text-white opacity-0 shadow-md transition group-hover:opacity-100 group-focus-visible:opacity-100">
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
            Full screen
          </span>
        </button>
      </div>
      {hasMultipleImages ? (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4">
          {images.map((image, index) => {
            const selected = index === selectedIndex;

            return (
              <button
                key={image.url}
                type="button"
                className={`overflow-hidden rounded-lg border bg-white transition focus-ring ${
                  selected
                    ? "border-electric ring-2 ring-electric/20"
                    : "border-slate-200 hover:border-slate-400"
                }`}
                onClick={() => setSelectedIndex(index)}
                aria-label={`View ${image.alt}`}
                aria-pressed={selected}
              >
                <Image
                  src={image.url}
                  alt={image.alt}
                  width={240}
                  height={180}
                  unoptimized
                  className="aspect-square w-full object-contain p-2"
                />
              </button>
            );
          })}
        </div>
      ) : null}

      {isPreviewOpen ? createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Product image preview"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setIsPreviewOpen(false);
            }
          }}
        >
          <button
            type="button"
            className="absolute right-4 top-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus-ring sm:right-6 sm:top-6"
            onClick={() => setIsPreviewOpen(false)}
            aria-label="Close full-screen preview"
            autoFocus
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>

          <div className="absolute left-1/2 top-4 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full bg-black/45 p-1 text-white sm:top-6">
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-white/20 focus-ring disabled:cursor-not-allowed disabled:opacity-40"
              onClick={() => changePreviewZoom(-0.5)}
              disabled={previewZoom <= 1}
              aria-label="Zoom out"
            >
              <ZoomOut className="h-5 w-5" aria-hidden="true" />
            </button>
            <span className="min-w-12 text-center text-sm font-semibold" aria-live="polite">
              {Math.round(previewZoom * 100)}%
            </span>
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-white/20 focus-ring disabled:cursor-not-allowed disabled:opacity-40"
              onClick={() => changePreviewZoom(0.5)}
              disabled={previewZoom >= 4}
              aria-label="Zoom in"
            >
              <ZoomIn className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {hasMultipleImages ? (
            <>
              <button
                type="button"
                className="absolute left-3 z-10 inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus-ring sm:left-6"
                onClick={showPrevious}
                aria-label="View previous image"
              >
                <ChevronLeft className="h-7 w-7" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="absolute right-3 z-10 inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus-ring sm:right-6"
                onClick={showNext}
                aria-label="View next image"
              >
                <ChevronRight className="h-7 w-7" aria-hidden="true" />
              </button>
            </>
          ) : null}

          <div
            className={`flex h-full w-full items-center justify-center overflow-hidden px-12 pb-10 pt-12 sm:px-20 ${
              previewZoom > 1 ? "cursor-zoom-in" : ""
            }`}
            onPointerMove={trackPreviewZoom}
            onWheel={(event) => {
              event.preventDefault();
              changePreviewZoom(event.deltaY < 0 ? 0.5 : -0.5);
            }}
          >
            <Image
              ref={previewImageRef}
              src={selectedImage.url}
              alt={selectedImage.alt}
              width={1600}
              height={1600}
              unoptimized
              priority
              className="max-h-full w-auto max-w-full select-none object-contain transition-transform duration-200 ease-out motion-reduce:transition-none"
              style={{ transform: `scale(${previewZoom})` }}
              draggable={false}
            />
          </div>

          {hasMultipleImages ? (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-white/10 px-3 py-1.5 text-sm font-medium text-white sm:bottom-6">
              {selectedIndex + 1} / {images.length}
            </div>
          ) : null}
        </div>,
        document.body
      ) : null}
    </div>
  );
}
