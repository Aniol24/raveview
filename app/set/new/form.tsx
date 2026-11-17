"use client"

import { useState, useTransition } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { Link2, Loader2 } from "lucide-react"
import { createSet, fetchSetMetadata, findSetByUrl } from "./actions"
import { PlatformIcon, platformName } from "@/components/platform-badge"
import { ThumbFallback } from "@/components/set-thumb"
import { formatDurationShort, niceMonth } from "@/lib/platform"

type Meta = Awaited<ReturnType<typeof fetchSetMetadata>>

function canonical(raw: string) {
  try {
    const u = new URL(raw.trim().replace("://on.soundcloud.com/", "://soundcloud.com/"))
    ;["utm_source", "utm_medium", "utm_campaign", "si", "time_continue", "t"].forEach((p) => u.searchParams.delete(p))
    return u.toString()
  } catch {
    return null
  }
}

export function NewSetForm() {
  const router = useRouter()
  const [url, setUrl] = useState("")
  const [meta, setMeta] = useState<Meta | null>(null)
  const [title, setTitle] = useState("")
  const [artist, setArtist] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()

  const lookup = (e?: React.FormEvent) => {
    e?.preventDefault()
    const c = canonical(url)
    if (!c || !/youtu\.?be|soundcloud\.com/i.test(c)) return setError("Pega un enlace válido de YouTube o SoundCloud.")
    setError(null)
    setMeta(null)
    start(async () => {
      try {
        const existing = await findSetByUrl(c)
        if (existing) return router.push(`/set/${existing.id}`)
        const m = await fetchSetMetadata(c)
        setMeta(m)
        setTitle(m.title)
        setArtist(m.artist)
      } catch (err: any) {
        setError(err?.message || "No se pudieron leer los datos del enlace.")
      }
    })
  }

  const save = () => {
    if (!meta) return
    start(async () => {
      try {
        const created = await createSet({
          title: title.trim() || meta.title || "Set sin título",
          artist: artist.trim() || meta.artist || "Artista desconocido",
          url: meta.url,
          platform: meta.platform,
          thumbnailUrl: meta.thumbnailUrl || undefined,
          uploadedAt: meta.uploadedAt || undefined,
          durationSec: meta.durationSec || undefined,
        })
        router.push(`/set/${created.id}`)
      } catch (err: any) {
        setError(err?.message || "No se pudo guardar el set.")
      }
    })
  }

  const field =
    "h-11 w-full rounded-xl border border-input bg-card px-3.5 text-[15px] outline-none transition placeholder:text-ash focus:border-white/25 focus:ring-2 focus:ring-ring"

  return (
    <div className="mt-8">
      <form onSubmit={lookup} className="flex flex-col gap-2 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Enlace del set</span>
          <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ash" />
          <input
            autoFocus
            inputMode="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=…"
            className={`${field} pl-10`}
          />
        </label>
        <button
          type="submit"
          disabled={pending || !url.trim()}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-input bg-card px-5 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
        >
          {pending && !meta ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Leer enlace
        </button>
      </form>
      {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}

      {meta ? (
        <section className="rv-rise mt-8 overflow-hidden rounded-2xl border border-border bg-card" aria-label="Vista previa">
          <div className="grid gap-0 sm:grid-cols-[220px_1fr]">
            <div className="relative aspect-video bg-muted sm:aspect-auto sm:min-h-[200px]">
              {meta.thumbnailUrl ? (
                <Image src={meta.thumbnailUrl} alt="" fill sizes="220px" className="object-cover" />
              ) : (
                <ThumbFallback />
              )}
            </div>
            <div className="space-y-4 p-5">
              <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-muted-foreground tabular">
                <span className="inline-flex items-center gap-1.5">
                  <PlatformIcon platform={meta.platform} /> {platformName(meta.platform)}
                </span>
                {meta.uploadedAt ? <span>{niceMonth(meta.uploadedAt)}</span> : null}
                {meta.durationSec ? <span>{formatDurationShort(meta.durationSec)}</span> : null}
              </div>
              <label className="block">
                <span className="text-xs text-muted-foreground">Título</span>
                <input value={title} onChange={(e) => setTitle(e.target.value)} className={`${field} mt-1.5 bg-background`} />
              </label>
              <label className="block">
                <span className="text-xs text-muted-foreground">Artista</span>
                <input value={artist} onChange={(e) => setArtist(e.target.value)} className={`${field} mt-1.5 bg-background`} />
              </label>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setMeta(null)}
                  className="h-10 rounded-lg px-4 text-sm text-muted-foreground hover:text-foreground"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={save}
                  disabled={pending}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition active:translate-y-px disabled:opacity-50"
                >
                  {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Añadir al catálogo
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  )
}
