"use client"

import { useRef } from "react"
import type { DjSet } from "@/lib/types"
import { MasonryItemWrapper } from "./feed-masonry-item"

const GRID =
  "grid items-start content-start gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-4 auto-rows-[6px]"

export function FeedMasonry({ sets }: { sets: DjSet[] }) {
  const gridRef = useRef<HTMLDivElement>(null)

  return (
    <div ref={gridRef} className={GRID}>
      {sets.map((s, i) => (
        <MasonryItemWrapper key={`${s.id ?? s.url ?? "item"}::${i}`} set={s} gridRef={gridRef} index={i} />
      ))}
    </div>
  )
}

/** Esqueleto con la misma forma que el grid (alturas variadas como el real). */
export function FeedMasonrySkeleton({ count = 10 }: { count?: number }) {
  const shapes = ["16 / 9", "1 / 1", "16 / 9", "16 / 9", "1 / 1"]
  return (
    <div className="columns-1 gap-4 sm:columns-2 md:columns-3 lg:columns-4 xl:columns-5 2xl:columns-4" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rv-skeleton mb-4 break-inside-avoid rounded-[14px]"
          style={{ aspectRatio: shapes[i % shapes.length] }}
        />
      ))}
    </div>
  )
}
