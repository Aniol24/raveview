import { redirect } from "next/navigation"
import { Navbar } from "@/components/navbar"
import { getUser } from "@/lib/auth"
import { query } from "@/lib/db"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import SearchUsers from "@/components/search-users"

export const dynamic = "force-dynamic"

export default async function FriendsPage() {
  const user = await getUser()
  if (!user) redirect("/login")

  // Últimas reseñas de la gente a la que sigo
  const rows = await query(
    `SELECT r.id, r.rating, r.comment, r.created_at, r.set_id,
            p.id AS p_id, p.display_name, p.username::text, p.avatar_url
       FROM follows f
       JOIN reviews r  ON r.user_id = f.following_id
       JOIN profiles p ON p.id = r.user_id
      WHERE f.follower_id = $1
      ORDER BY r.created_at DESC
      LIMIT 20`,
    [user.id]
  )
  const friendReviews = rows.map((r) => ({
    id: r.id, rating: r.rating, comment: r.comment, created_at: r.created_at, set_id: r.set_id,
    profiles: { id: r.p_id, display_name: r.display_name, username: r.username, avatar_url: r.avatar_url },
  }))

  let setsById: Record<string, any> = {}
  if (friendReviews.length > 0) {
    const unique = [...new Set(friendReviews.map((r) => r.set_id))]
    const sets = await query("SELECT id, title, artist_name, thumbnail_url, platform FROM dj_sets WHERE id = ANY($1::uuid[])", [unique])
    setsById = Object.fromEntries(sets.map((s) => [s.id, s]))
  }

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-10">

        <h1 className="text-2xl font-bold mb-4">Añadir Amigos</h1>

        <SearchUsers currentUserId={user.id} />

        <Separator className="my-8" />

        <section>
          <h2 className="text-lg font-semibold mb-4">Actividad reciente</h2>

          {friendReviews.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              Tus amigos no han dejado reseñas todavía.
            </p>
          ) : (
            <div className="space-y-4">
              {friendReviews.map((review) => {
                const set = setsById[review.set_id]

                return (
                  <div
                    key={review.id}
                    className="flex gap-4 border rounded-lg bg-card p-4"
                  >
                    {/* SET THUMBNAIL */}
                    {set?.thumbnail_url ? (
                      <img
                        src={set.thumbnail_url}
                        alt={set.title}
                        className="w-20 h-20 rounded-md object-cover bg-muted"
                      />
                    ) : (
                      <div className="w-20 h-20 bg-muted flex items-center justify-center text-xs rounded-md">
                        IMG
                      </div>
                    )}

                    {/* CONTENT */}
                    <div className="flex-1">

                      {/* USER */}
                      <a
                        href={`/profile/${review.profiles?.username}`}
                        className="flex items-center gap-2 mb-1 hover:underline"
                      >
                        <Avatar className="h-6 w-6">
                          <AvatarImage src={review.profiles?.avatar_url || ""} />
                          <AvatarFallback>
                            {review.profiles?.display_name
                              ?.slice(0, 2)
                              .toUpperCase() ?? "??"}
                          </AvatarFallback>
                        </Avatar>

                        <span className="font-medium text-sm">
                          {review.profiles?.display_name}
                        </span>
                      </a>

                      {/* SET TITLE */}
                      <a
                        href={`/set/${set?.id}`}
                        className="font-semibold text-lg hover:underline"
                      >
                        {set?.title ?? "Set desconocido"}
                      </a>

                      {/* RATING */}
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xl font-bold">
                          {Number(review.rating).toFixed(1).replace(".0", "")}
                        </span>
                        <span className="text-xs text-muted-foreground">/10</span>
                      </div>

                      {/* COMMENT */}
                      {review.comment ? (
                        <p className="text-sm text-muted-foreground mt-2">
                          {review.comment}
                        </p>
                      ) : (
                        <p className="text-xs italic text-muted-foreground mt-2">
                          Sin comentario
                        </p>
                      )}
                    </div>

                  </div>
                )
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
