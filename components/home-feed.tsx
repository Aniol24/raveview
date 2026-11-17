"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import type { DjSet } from "@/lib/types"
import { FeedMasonry } from "@/components/feed-masonry"
import { Segmented } from "@/components/segmented"

type Tab = "top" | "recent"

export function HomeFeed({ top, recent }: { top: DjSet[]; recent: DjSet[] }) {
  const [tab, setTab] = useState<Tab>("top")
  const sets = tab === "top" ? top : recent

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Sets</p>
          <h2 id="feed-title" className="mt-2 text-xl font-semibold tracking-[-0.02em] md:text-2xl">
            {tab === "top" ? "Mejor valorados" : "Añadidos recientemente"}
          </h2>
        </div>
        <div className="flex items-center gap-4">
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: "top", label: "Mejor valorados" },
              { value: "recent", label: "Recientes" },
            ]}
            label="Ordenar sets"
          />
          <Link
            href="/discovery"
            className="hidden items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
          >
            Ver todos <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {sets.length > 0 ? (
        <FeedMasonry key={tab} sets={sets} />
      ) : (
        <div className="rounded-2xl border border-dashed border-border px-6 py-16 text-center">
          <p className="font-medium">Todavía no hay sets.</p>
          <p className="mt-1 text-sm text-muted-foreground">Cuando un administrador añada el primero, aparecerá aquí.</p>
        </div>
      )}
    </>
  )
}
