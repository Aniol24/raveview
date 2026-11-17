"use client"

import { useState } from "react"
import Image from "next/image"
import { Play } from "lucide-react"
import type { DjSet } from "@/lib/types"
import { getYouTubeId } from "@/lib/platform"
import { useSetThumb, setAspect, ThumbFallback } from "@/components/set-thumb"
import { platformName } from "@/components/platform-badge"
import { cn } from "@/lib/utils"

function embedUrl(set: DjSet) {
  if (set.platform === "youtube") {
    const id = getYouTubeId(set.url)
    return id ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0` : null
  }
  const p = new URLSearchParams({ url: set.url, auto_play: "true", visual: "true", color: "#c8eb6a", show_comments: "false" })
  return `https://w.soundcloud.com/player/?${p}`
}

/** Carátula que se convierte en el reproductor embebido al pulsar (no carga iframes de terceros hasta entonces). */
export function SetPlayer({ set }: { set: DjSet }) {
  const [playing, setPlaying] = useState(false)
  const { src } = useSetThumb(set)
  const embed = embedUrl(set)

  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-border bg-card"
      style={{ aspectRatio: set.platform === "youtube" ? setAspect(set.platform) : "4 / 3" }}
    >
      {playing && embed ? (
        <iframe
          src={embed}
          title={`${set.title} — reproductor`}
          className="rv-img absolute inset-0 h-full w-full"
          onLoad={(e) => e.currentTarget.setAttribute("data-loaded", "true")}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => (embed ? setPlaying(true) : window.open(set.url, "_blank", "noopener"))}
          className="group absolute inset-0 h-full w-full outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          aria-label={`Reproducir ${set.title}`}
        >
          {src ? (
            <>
              {set.platform === "soundcloud" ? (
                <Image src={src} alt="" fill sizes="60vw" className="scale-125 object-cover opacity-40 blur-2xl" aria-hidden />
              ) : null}
              <Image
                src={src}
                alt=""
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 60vw"
                className={cn("rv-img", set.platform === "soundcloud" ? "object-contain p-8" : "object-cover")}
                onLoad={(e) => e.currentTarget.setAttribute("data-loaded", "true")}
              />
            </>
          ) : (
            <ThumbFallback />
          )}
          <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          <span className="absolute bottom-4 left-4 inline-flex items-center gap-2.5 rounded-full bg-primary py-2 pl-2 pr-4 text-sm font-medium text-primary-foreground shadow-lg shadow-black/40 transition-transform duration-200 group-hover:scale-[1.03] group-active:scale-[0.98]">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-foreground/10">
              <Play className="h-3.5 w-3.5 fill-current" />
            </span>
            Escuchar aquí
          </span>
          <span className="absolute bottom-5 right-4 text-xs text-white/60">vía {platformName(set.platform)}</span>
        </button>
      )}
    </div>
  )
}
