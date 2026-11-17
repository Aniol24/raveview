import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowUpRight, MapPin } from "lucide-react"
import { Navbar } from "@/components/navbar"
import { SetPlayer } from "@/components/set-player"
import { ReviewComposer } from "@/components/review-composer"
import { PlatformIcon, platformName } from "@/components/platform-badge"
import { RatingChip, ScoreBar, formatScore } from "@/components/rating"
import { UserAvatar } from "@/components/user-avatar"
import { WasThere } from "@/components/review-row"
import { getMe, getSetWithReviews } from "@/lib/actions"
import { formatDurationShort, niceMonth, timeAgo } from "@/lib/platform"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const data = await getSetWithReviews(id).catch(() => null)
  return data ? { title: `${data.set.title} — ${data.set.artist}` } : { title: "Set no encontrado" }
}

export default async function SetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [data, me] = await Promise.all([getSetWithReviews(id).catch(() => null), getMe()])
  if (!data) notFound()

  const { set, reviews } = data
  const mine = me ? reviews.find((r) => r.userId === me.id) ?? null : null
  const others = reviews.filter((r) => r.userId !== me?.id)
  const present = reviews.filter((r) => r.wasPresent).length
  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0
  const dist = Array.from({ length: 10 }, (_, i) => reviews.filter((r) => r.rating === 10 - i).length)
  const maxDist = Math.max(1, ...dist)

  return (
    <div className="min-h-[100dvh]">
      <Navbar />

      <main className="container-rv pb-20 pt-6 md:pt-10">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Reproductor */}
          <div className="min-w-0 lg:col-span-7">
            <SetPlayer set={set} />
          </div>

          {/* Información + nota */}
          <aside className="min-w-0 lg:col-span-5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-muted-foreground tabular">
              <span className="inline-flex items-center gap-1.5">
                <PlatformIcon platform={set.platform} /> {platformName(set.platform)}
              </span>
              {set.uploadedAt ? <span>{niceMonth(set.uploadedAt)}</span> : null}
              {set.durationSec ? <span>{formatDurationShort(set.durationSec)}</span> : null}
            </div>

            <h1 className="mt-3 text-[clamp(1.5rem,2.6vw,2.1rem)] font-semibold leading-[1.12] tracking-[-0.03em] text-balance">
              {set.title}
            </h1>
            <p className="mt-2 text-base text-muted-foreground">{set.artist}</p>

            <div className="mt-6 flex flex-wrap gap-2">
              <a
                href={set.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-input bg-card px-3.5 text-sm transition-colors hover:bg-muted"
              >
                Abrir en {platformName(set.platform)} <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
              </a>
              <a
                href="#tu-resena"
                className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition active:translate-y-px"
              >
                {mine ? "Editar mi reseña" : "Puntuar este set"}
              </a>
            </div>

            {/* Nota */}
            <section className="mt-8 rounded-2xl border border-border bg-card p-5" aria-label="Valoración">
              <div className="flex items-end justify-between gap-6">
                <div>
                  <p className="eyebrow">Nota media</p>
                  <p className="mt-2 flex items-baseline gap-1.5 font-mono tabular">
                    <span className="text-5xl font-medium tracking-[-0.04em]">{reviews.length ? formatScore(Math.round(avg * 10) / 10) : "—"}</span>
                    <span className="text-sm text-muted-foreground">/10</span>
                  </p>
                </div>
                <div className="text-right text-sm text-muted-foreground">
                  <p>
                    <span className="font-mono text-foreground tabular">{reviews.length}</span>{" "}
                    {reviews.length === 1 ? "reseña" : "reseñas"}
                  </p>
                  {present > 0 ? (
                    <p className="mt-1 inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-primary" />
                      <span className="font-mono text-foreground tabular">{present}</span> estuvieron allí
                    </p>
                  ) : null}
                </div>
              </div>
              <ScoreBar value={avg} className="mt-4" />

              {reviews.length > 1 ? (
                <div className="mt-5 grid grid-cols-10 items-end gap-1.5" aria-label="Distribución de notas">
                  {dist
                    .slice()
                    .reverse()
                    .map((n, i) => (
                      <div key={i} className="flex flex-col items-center gap-1.5">
                        <div className="flex h-14 w-full items-end overflow-hidden rounded-sm bg-white/[0.04]">
                          <div
                            className="w-full rounded-sm bg-primary/80"
                            style={{ height: `${(n / maxDist) * 100}%` }}
                            title={`${n} × ${i + 1}`}
                          />
                        </div>
                        <span className="font-mono text-[10px] text-ash tabular">{i + 1}</span>
                      </div>
                    ))}
                </div>
              ) : null}
            </section>
          </aside>
        </div>

        {/* Reseñas */}
        <div className="mt-14 grid gap-10 lg:grid-cols-12 lg:gap-12">
          <section id="tu-resena" className="min-w-0 scroll-mt-24 lg:col-span-5 lg:order-2">
            <div className="lg:sticky lg:top-24">
              <p className="eyebrow">{mine ? "Tu reseña" : "Tu turno"}</p>
              <h2 className="mt-2 text-xl font-semibold tracking-[-0.02em]">{mine ? "Tu valoración" : "Puntúa este set"}</h2>
              <div className="mt-4">
                {me ? (
                  <ReviewComposer
                    setId={set.id}
                    initial={mine ? { rating: mine.rating, comment: mine.comment, wasPresent: mine.wasPresent } : null}
                  />
                ) : (
                  <div className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
                    <Link href={`/login?redirectedFrom=/set/${set.id}`} className="font-medium text-foreground underline-offset-4 hover:underline">
                      Inicia sesión
                    </Link>{" "}
                    para puntuar y comentar este set.
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className="min-w-0 lg:col-span-7 lg:order-1" aria-labelledby="reviews-title">
            <p className="eyebrow">Comunidad</p>
            <h2 id="reviews-title" className="mt-2 text-xl font-semibold tracking-[-0.02em]">
              Reseñas <span className="font-mono text-base font-normal text-muted-foreground tabular">{others.length}</span>
            </h2>

            {others.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-dashed border-border px-5 py-10 text-center text-sm text-muted-foreground">
                {mine ? "De momento solo está tu reseña." : "Nadie ha reseñado este set todavía. Puedes ser el primero."}
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-border border-y border-border">
                {others.map((r) => (
                  <li key={r.userId} className="flex gap-3.5 py-5">
                    <Link href={`/profile/${r.username}`} className="shrink-0">
                      <UserAvatar name={r.userName} src={r.avatarUrl} className="h-9 w-9" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 text-sm">
                          <Link href={`/profile/${r.username}`} className="font-medium hover:underline underline-offset-4">
                            {r.userName}
                          </Link>
                          <span className="ml-2 font-mono text-xs text-ash tabular">{timeAgo(r.createdAt)}</span>
                        </div>
                        <RatingChip value={r.rating} size="md" />
                      </div>
                      {r.wasPresent ? <WasThere className="mt-1.5" /> : null}
                      {r.comment ? (
                        <p className="mt-2 max-w-[65ch] whitespace-pre-line text-[15px] leading-relaxed text-foreground/85">{r.comment}</p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}
