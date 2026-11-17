"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Loader2, Search, X } from "lucide-react"
import { FeedMasonry, FeedMasonrySkeleton } from "@/components/feed-masonry"
import { Segmented } from "@/components/segmented"
import { browseSets, type BrowsePlatform, type BrowseSort } from "@/lib/actions"
import type { DjSet } from "@/lib/types"

const PAGE_SIZE = 30

export default function DiscoveryClient() {
  const router = useRouter()
  const sp = useSearchParams()

  const [query, setQuery] = useState((sp.get("q") ?? "").trim())
  const [platform, setPlatform] = useState<BrowsePlatform>((sp.get("p") as BrowsePlatform) || "all")
  const [sort, setSort] = useState<BrowseSort>((sp.get("sort") as BrowseSort) || "recent")

  const [sets, setSets] = useState<DjSet[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const reqId = useRef(0)

  const q = query.trim()
  const searching = q.length >= 2

  // Mantener la URL sincronizada (compartible), sin recargar
  useEffect(() => {
    const p = new URLSearchParams()
    if (q) p.set("q", q)
    if (platform !== "all") p.set("p", platform)
    if (sort !== "recent") p.set("sort", sort)
    const next = p.toString()
    if (next !== sp.toString()) router.replace(`/discovery${next ? `?${next}` : ""}`, { scroll: false })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, platform, sort])

  const load = useCallback(
    async (offset: number) => {
      const id = ++reqId.current
      const page = await browseSets({ q: searching ? q : "", platform, sort, offset, limit: PAGE_SIZE })
      if (id !== reqId.current) return
      setSets((prev) => (offset === 0 ? page : [...prev, ...page]))
      setHasMore(page.length === PAGE_SIZE)
    },
    [q, searching, platform, sort]
  )

  useEffect(() => {
    setLoading(true)
    setError(null)
    const t = setTimeout(() => {
      load(0)
        .catch((e) => setError(e?.message ?? "Error cargando sets"))
        .finally(() => setLoading(false))
    }, 220)
    return () => clearTimeout(t)
  }, [load])

  const more = async () => {
    setLoadingMore(true)
    try {
      await load(sets.length)
    } catch (e: any) {
      setError(e?.message ?? "Error cargando más sets")
    } finally {
      setLoadingMore(false)
    }
  }

  return (
    <main className="container-rv pb-20 pt-8 md:pt-12">
      <p className="eyebrow">Descubrir</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] md:text-3xl">
        {searching ? (
          <>
            Resultados para <span className="text-primary">“{q}”</span>
          </>
        ) : (
          "Todos los sets"
        )}
      </h1>

      <div className="sticky top-14 z-30 -mx-[clamp(16px,4vw,40px)] mt-6 border-b border-border bg-background/85 px-[clamp(16px,4vw,40px)] py-3 backdrop-blur-xl md:top-16">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <form
            role="search"
            onSubmit={(e) => e.preventDefault()}
            className="relative w-full md:max-w-md"
          >
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ash" />
            <input
              type="search"
              autoFocus={!q}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="DJ, título, club, festival…"
              aria-label="Buscar sets"
              className="h-11 w-full rounded-xl border border-input bg-card pl-10 pr-10 text-[15px] outline-none transition placeholder:text-ash focus:border-white/25 focus:ring-2 focus:ring-ring [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-white/[0.06] hover:text-foreground"
                aria-label="Borrar búsqueda"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </form>

          <div className="flex flex-wrap items-center gap-2 md:ml-auto md:flex-nowrap">
            <Segmented
              value={platform}
              onChange={setPlatform}
              label="Plataforma"
              options={[
                { value: "all", label: "Todo" },
                { value: "youtube", label: "YouTube" },
                { value: "soundcloud", label: "SoundCloud" },
              ]}
            />
            <Segmented
              value={sort}
              onChange={setSort}
              label="Orden"
              options={[
                { value: "recent", label: "Recientes" },
                { value: "top", label: "Mejor nota" },
              ]}
            />
          </div>
        </div>
      </div>

      <div className="mt-6">
        {loading ? (
          <FeedMasonrySkeleton />
        ) : error ? (
          <p className="py-12 text-center text-destructive">{error}</p>
        ) : sets.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border px-6 py-16 text-center">
            <p className="font-medium">{searching ? `Nada para “${q}”.` : "No hay sets con estos filtros."}</p>
            <p className="mt-1 text-sm text-muted-foreground">Prueba con el nombre del DJ o del evento, o quita filtros.</p>
          </div>
        ) : (
          <>
            <FeedMasonry key={`${q}|${platform}|${sort}`} sets={sets} />
            {hasMore ? (
              <div className="mt-10 flex justify-center">
                <button
                  type="button"
                  onClick={more}
                  disabled={loadingMore}
                  className="inline-flex h-10 min-w-[200px] items-center justify-center gap-2 rounded-lg border border-input bg-card px-4 text-sm transition-colors hover:bg-muted disabled:opacity-60"
                >
                  {loadingMore ? <Loader2 className="h-4 w-4 animate-spin" /> : "Cargar más"}
                </button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </main>
  )
}
