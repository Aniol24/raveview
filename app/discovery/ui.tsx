"use client"

import { useEffect, useMemo, useState } from "react"
import Image from "next/image"
import { useRouter, useSearchParams } from "next/navigation"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { FeedMasonry } from "@/components/feed-masonry"
import { supabaseBrowser } from "@/lib/supabase-client"
import type { DjSet } from "@/lib/types"
import { Search, Loader2 } from "lucide-react"
import wallpaper from "@/public/img/wallpaper.jpg"

const PAGE_SIZE = 30

export default function DiscoveryClient() {
  const router = useRouter()
  const sp = useSearchParams()

  const [query, setQuery] = useState((sp.get("q") ?? "").trim())

  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [results, setResults] = useState<DjSet[]>([])
  const [fallbackSets, setFallbackSets] = useState<DjSet[]>([])
  const [fallbackOffset, setFallbackOffset] = useState(0)
  const [fallbackHasMore, setFallbackHasMore] = useState(true)

  const q = useMemo(() => query.trim(), [query])
  const canSearch = q.length >= 2

  const mapRows = (data: any[] | null): DjSet[] =>
    data?.map((r: any) => ({
      id: r.id,
      title: r.title,
      artist: r.artist,
      url: r.url,
      platform: r.platform,
      durationSec: r.durationSec ?? undefined,
      uploadedAt: r.uploadedAt ?? undefined,
      rating: typeof r.rating === "number" ? r.rating : 0,
      reviewCount: typeof r.reviewCount === "number" ? r.reviewCount : 0,
      thumbnailUrl: undefined,
    })) ?? []

  useEffect(() => {
    setQuery((sp.get("q") ?? "").trim())
  }, [sp])

  const loadFallbackPage = async (offset: number, append: boolean) => {
    const { data, error } = await supabaseBrowser
      .from("dj_sets_public")
      .select("*")
      .order("uploadedAt", { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1)

    if (error) throw new Error(error.message)

    const page = mapRows(data as any[])
    setFallbackHasMore(page.length === PAGE_SIZE)
    setFallbackOffset(offset + page.length)
    setFallbackSets((prev) => (append ? [...prev, ...page] : page))
  }

  const runSearchOrFallback = async () => {
    setLoading(true)
    setError(null)

    try {
      if (!canSearch) {
        setResults([])
        await loadFallbackPage(0, false)
        return
      }

      const pattern = `%${q}%`
      const { data, error } = await supabaseBrowser
        .from("dj_sets_public")
        .select("*")
        .or(`title.ilike.${pattern},artist.ilike.${pattern}`)
        .order("rating", { ascending: false })
        .order("reviewCount", { ascending: false })
        .order("uploadedAt", { ascending: false })
        .limit(60)

      if (error) throw new Error(error.message)

      const found = mapRows(data as any[])
      if (found.length > 0) {
        setResults(found)
      } else {
        setResults([])
        await loadFallbackPage(0, false)
      }
    } catch (e: any) {
      setError(e?.message ?? "Error en discovery")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    const t = setTimeout(async () => {
      if (cancelled) return
      await runSearchOrFallback()
    }, 250)

    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [q])

  const go = () => {
    const next = query.trim()
    if (!next) return
    router.replace(`/discovery?q=${encodeURIComponent(next)}`)
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    go()
  }

  const showingResults = results.length > 0

  const loadMoreFallback = async () => {
    if (!fallbackHasMore || loadingMore) return
    setLoadingMore(true)
    try {
      await loadFallbackPage(fallbackOffset, true)
    } catch (e: any) {
      setError(e?.message ?? "Error cargando más sets")
    } finally {
      setLoadingMore(false)
    }
  }

  return (
    <div>
      <section className="relative h-[25vh] w-full overflow-hidden">
        <Image
          src={wallpaper}
          alt="Discovery background"
          fill
          className="object-cover object-center"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/60 to-background backdrop-blur-sm" />

        <div className="relative z-10 flex flex-col items-center justify-center h-full text-center px-4">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white drop-shadow-lg">
            DISCOVERY
          </h1>
          <p className="mt-2 text-sm text-white/80">
            Busca y descubre sets por artista o título.
          </p>
        </div>
      </section>

      <main className="w-full px-4 sm:px-6 lg:px-8 py-6">
        {/* SEARCH */}
        <div className="mb-8 max-w-md mx-auto">
          <div className="flex gap-2 sm:block">
            <form onSubmit={onSubmit} className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Buscar por DJ o título del set..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-10"
                aria-label="Buscar sets"
              />
            </form>

            <Button
              type="button"
              onClick={go}
              className="sm:hidden"
              disabled={!query.trim()}
              aria-label="Buscar"
            >
              <Search className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* CONTENT */}
        <section className="max-w-screen-xl mx-auto">
          <div className="mb-4 flex items-end justify-between">
            <h2 className="text-2xl font-semibold">
              {showingResults ? "Resultados" : "Últimos subidos"}
            </h2>
          </div>

          {loading ? (
            <div className="py-16 flex items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              <span className="ml-2 text-sm text-muted-foreground">Cargando…</span>
            </div>
          ) : error ? (
            <div className="py-12 text-center text-destructive">{error}</div>
          ) : showingResults ? (
            <FeedMasonry sets={results} />
          ): canSearch ? (
              <div className="py-20 text-center">
              <p className="text-lg text-muted-foreground">
              No se ha encontrado ningún dj set :(
              </p>
              </div>
              ) : fallbackSets.length > 0 ? (
            <>
              <FeedMasonry sets={fallbackSets} />

              <div className="mt-8 flex justify-center">
                <Button
                  variant="outline"
                  onClick={loadMoreFallback}
                  disabled={!fallbackHasMore || loadingMore}
                  className="min-w-[220px]"
                >
                  {loadingMore ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Cargando…
                    </>
                  ) : fallbackHasMore ? (
                    "Cargar más"
                  ) : (
                    "No hay más sets"
                  )}
                </Button>
              </div>
            </>
          ) : (
            <div className="py-12 text-center">
              <p className="text-muted-foreground">No hay sets todavía.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}