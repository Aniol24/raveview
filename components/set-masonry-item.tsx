"use client"

import Link from "next/link"
import Image from "next/image"
import type { DjSet } from "@/lib/types"
import { PlatformIcon, platformName } from "@/components/platform-badge"
import { RatingChip } from "@/components/rating"
import { useSetThumb, setAspect, ThumbFallback } from "@/components/set-thumb"
import { formatDuration, niceMonth } from "@/lib/platform"
import { cn } from "@/lib/utils"

export function SetMasonryItem(props: DjSet & { priority?: boolean }) {
  const { id, title, artist, platform, url, durationSec, uploadedAt, rating, reviewCount, thumbnailUrl, priority } = props
  const { src, loading } = useSetThumb({ platform, url, thumbnailUrl })

  return (
    <Link
      href={`/set/${id}`}
      className="group relative block overflow-hidden rounded-[14px] border border-border bg-card outline-none transition-[border-color,transform] duration-200 hover:border-white/15 focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={`${title} — ${artist}`}
    >
      <div className="relative w-full" style={{ aspectRatio: setAspect(platform) }}>
        {src ? (
          <Image
            src={src}
            alt=""
            fill
            priority={priority}
            className="rv-img object-cover group-hover:scale-[1.04] group-focus-visible:scale-[1.04]"
            onLoad={(e) => e.currentTarget.setAttribute("data-loaded", "true")}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
          />
        ) : loading ? (
          <div className="rv-skeleton absolute inset-0" />
        ) : (
          <ThumbFallback />
        )}

        {/* Siempre visible: nota */}
        <div className="absolute left-2 top-2 z-20 rounded-md bg-black/65 px-1.5 py-1 backdrop-blur-md">
          <RatingChip value={rating} size="xs" />
        </div>

        {/* Siempre visible: plataforma + duración */}
        <div className="absolute bottom-2 right-2 z-20 flex items-center gap-1.5 rounded-md bg-black/65 px-1.5 py-1 font-mono text-[11px] leading-none text-white/90 tabular backdrop-blur-md transition-opacity duration-200 group-hover:opacity-0 [@media(hover:none)]:opacity-0">
          <PlatformIcon platform={platform} className="h-3 w-3" />
          <span className="sr-only">{platformName(platform)}</span>
          {durationSec ? formatDuration(durationSec) : null}
        </div>

        {/* Al pasar el ratón (o siempre en pantallas táctiles): título y artista */}
        <div
          className={cn(
            "absolute inset-x-0 bottom-0 z-10 flex flex-col justify-end p-3.5 pt-12 text-white",
            "bg-gradient-to-t from-black/90 via-black/55 to-transparent",
            "opacity-0 translate-y-2 transition-all duration-300 ease-out",
            "group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0",
            "[@media(hover:none)]:opacity-100 [@media(hover:none)]:translate-y-0"
          )}
        >
          <h3 className="line-clamp-2 text-[0.92rem] font-semibold leading-snug tracking-[-0.01em]">{title}</h3>
          <div className="mt-1 flex items-center justify-between gap-3 text-[0.8rem] text-white/70">
            <span className="truncate">{artist}</span>
            <span className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] tabular">
              <PlatformIcon platform={platform} className="h-3 w-3" />
              {durationSec ? formatDuration(durationSec) : uploadedAt ? niceMonth(uploadedAt) : null}
            </span>
          </div>
          {reviewCount ? (
            <span className="sr-only">{reviewCount} reseñas</span>
          ) : null}
        </div>
      </div>
    </Link>
  )
}
