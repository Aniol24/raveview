import { redirect } from "next/navigation"
import { Navbar } from "@/components/navbar"
import SearchUsers from "@/components/search-users"
import { ReviewList } from "@/components/review-row"
import { UserAvatar } from "@/components/user-avatar"
import { getUser } from "@/lib/auth"
import { query } from "@/lib/db"
import { getFriendsActivity } from "@/lib/actions"
import Link from "next/link"

export const dynamic = "force-dynamic"
export const metadata = { title: "Amigos" }

export default async function FriendsPage() {
  const user = await getUser()
  if (!user) redirect("/login")

  const [activity, following] = await Promise.all([
    getFriendsActivity(30),
    query<{ username: string; display_name: string | null; avatar_url: string | null }>(
      `SELECT p.username::text, p.display_name, p.avatar_url
         FROM follows f JOIN profiles p ON p.id = f.following_id
        WHERE f.follower_id = $1 ORDER BY f.created_at DESC`,
      [user.id]
    ),
  ])

  return (
    <div className="min-h-[100dvh]">
      <Navbar />
      <main className="container-rv pb-20 pt-8 md:pt-12">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <section className="min-w-0 lg:col-span-8" aria-labelledby="activity-title">
            <p className="eyebrow">Amigos</p>
            <h1 id="activity-title" className="mt-2 text-2xl font-semibold tracking-[-0.03em] md:text-3xl">
              Lo que están escuchando
            </h1>
            <p className="mt-2 max-w-[55ch] text-sm text-muted-foreground">
              Las últimas reseñas de la gente a la que sigues.
            </p>

            <div className="mt-6">
              {activity.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border px-6 py-14 text-center">
                  <p className="font-medium">
                    {following.length === 0 ? "Aún no sigues a nadie." : "Tus amigos todavía no han reseñado nada."}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {following.length === 0
                      ? "Busca a alguien por su nombre o @usuario y síguelo para ver aquí su actividad."
                      : "Cuando lo hagan, sus reseñas aparecerán aquí."}
                  </p>
                </div>
              ) : (
                <ReviewList items={activity} />
              )}
            </div>
          </section>

          <aside className="min-w-0 lg:col-span-4">
            <div className="lg:sticky lg:top-24">
              <h2 className="text-sm font-medium">Buscar personas</h2>
              <div className="mt-3">
                <SearchUsers currentUserId={user.id} />
              </div>

              <h2 className="mt-10 flex items-baseline gap-2 text-sm font-medium">
                Siguiendo <span className="font-mono text-xs text-muted-foreground tabular">{following.length}</span>
              </h2>
              {following.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">Nadie todavía.</p>
              ) : (
                <ul className="mt-3 space-y-1">
                  {following.map((f) => (
                    <li key={f.username}>
                      <Link
                        href={`/profile/${f.username}`}
                        className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-white/[0.04]"
                      >
                        <UserAvatar name={f.display_name || f.username} src={f.avatar_url} className="h-8 w-8" />
                        <span className="min-w-0">
                          <span className="block truncate text-sm">{f.display_name || f.username}</span>
                          <span className="block truncate font-mono text-xs text-muted-foreground">@{f.username}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}
