import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Search } from "lucide-react"
import { Navbar } from "@/components/navbar"
import { HomeFeed } from "@/components/home-feed"
import { ReviewList } from "@/components/review-row"
import { getMe, getRecentReviews, getRecentSets, getTopSets } from "@/lib/actions"
import wallpaper from "@/public/img/wallpaper.jpg"

export const dynamic = "force-dynamic"

export default async function HomePage() {
  const [top, recent, reviews, me] = await Promise.all([
    getTopSets(30),
    getRecentSets(0, 30),
    getRecentReviews(6),
    getMe(),
  ])

  return (
    <div className="min-h-[100dvh]">
      <Navbar />

      {/* Cabecera */}
      <section className="container-rv grid gap-8 pb-10 pt-10 md:pt-16 lg:grid-cols-12 lg:items-end lg:gap-12 lg:pb-14">
        <div className="min-w-0 lg:col-span-7">
          <p className="eyebrow">Reseñas de DJ sets</p>
          <h1 className="mt-4 max-w-[18ch] text-[clamp(2.1rem,5vw,3.6rem)] font-semibold leading-[1.02] tracking-[-0.035em]">
            Escucha sets. Puntúalos. Mira qué escuchan tus amigos.
          </h1>
          <p className="mt-5 max-w-[52ch] text-[15px] leading-relaxed text-muted-foreground md:text-base">
            Sesiones de YouTube y SoundCloud, puntuadas del 1 al 10 por gente que las ha escuchado entera, o que estaba
            en la pista.
          </p>

          <form action="/discovery" className="mt-8 flex max-w-xl gap-2" role="search">
            <label className="relative flex-1">
              <span className="sr-only">Buscar sets</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ash" />
              <input
                name="q"
                type="search"
                placeholder="Busca un DJ, un club, un festival…"
                className="h-12 w-full rounded-xl border border-input bg-card pl-10 pr-4 text-[15px] outline-none transition placeholder:text-ash focus:border-white/25 focus:ring-2 focus:ring-ring"
              />
            </label>
            <button
              type="submit"
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground transition active:translate-y-px"
            >
              Buscar
            </button>
          </form>

          {!me ? (
            <p className="mt-4 text-sm text-muted-foreground">
              <Link href="/login" className="text-foreground underline-offset-4 hover:underline">
                Crea una cuenta
              </Link>{" "}
              para reseñar y seguir a otros.
            </p>
          ) : null}
        </div>

        <div className="relative hidden overflow-hidden rounded-2xl border border-border lg:col-span-5 lg:block">
          <Image
            src={wallpaper}
            alt=""
            priority
            className="aspect-[5/4] w-full object-cover grayscale contrast-125"
            sizes="40vw"
          />
          <div className="absolute inset-0 bg-gradient-to-tr from-background/80 via-background/10 to-transparent" />
        </div>
      </section>

      {/* Grid */}
      <section className="container-rv pb-16" aria-labelledby="feed-title">
        <HomeFeed top={top} recent={recent} />
      </section>

      {/* Reseñas recientes */}
      {reviews.length > 0 ? (
        <section className="container-rv pb-20" aria-labelledby="recent-reviews">
          <div className="mb-2 flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Comunidad</p>
              <h2 id="recent-reviews" className="mt-2 text-xl font-semibold tracking-[-0.02em] md:text-2xl">
                Reseñas recientes
              </h2>
            </div>
            <Link
              href={me ? "/friends" : "/discovery"}
              className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {me ? "Tus amigos" : "Explorar"} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-4 grid gap-x-12 lg:grid-cols-2">
            <ReviewList items={reviews.slice(0, 3)} />
            {reviews.length > 3 ? <ReviewList items={reviews.slice(3, 6)} /> : null}
          </div>
        </section>
      ) : null}
    </div>
  )
}
