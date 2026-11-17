"use client"

import Image from "next/image"
import type { Platform } from "@/lib/types"
import { getThumbnailUrl } from "@/lib/platform"
import { useSoundCloudThumb } from "@/hooks/use-soundcloud-thumb"
import { LogoMark } from "@/components/logo"
import { cn } from "@/lib/utils"

/** Resuelve la carátula de un set (guardada, YouTube por ID o SoundCloud vía API). */
export function useSetThumb(set: { platform: Platform; url: string; thumbnailUrl?: string | null }) {
  const yt = getThumbnailUrl({ platform: set.platform, url: set.url, thumbnailUrl: set.thumbnailUrl ?? undefined })
  const { thumb: sc, loading } = useSoundCloudThumb(
    set.platform === "soundcloud" && !set.thumbnailUrl ? set.url : undefined
  )
  const src = set.thumbnailUrl || (set.platform === "youtube" ? yt : sc)
  return { src, loading }
}

export const setAspect = (platform: Platform) => (platform === "youtube" ? "16 / 9" : "1 / 1")

export function ThumbFallback({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,#1f1f23,#0f0f11_70%)]",
        className
      )}
    >
      <LogoMark className="h-8 w-8 text-ash opacity-60" />
    </div>
  )
}

/** Miniatura cuadrada pequeña para listas (reseñas, actividad). */
export function SetThumb({
  set,
  className,
  sizes = "64px",
}: {
  set: { platform: Platform; url: string; thumbnailUrl?: string | null; title?: string }
  className?: string
  sizes?: string
}) {
  const { src, loading } = useSetThumb(set)
  return (
    <div className={cn("relative overflow-hidden rounded-lg bg-muted", className)}>
      {src ? (
        <Image src={src} alt={set.title ?? ""} fill sizes={sizes} className="rv-img object-cover" onLoad={(e) => e.currentTarget.setAttribute("data-loaded", "true")} />
      ) : loading ? (
        <div className="rv-skeleton h-full w-full" />
      ) : (
        <ThumbFallback />
      )}
    </div>
  )
}
