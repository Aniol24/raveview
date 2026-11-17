import { redirect } from "next/navigation"
import Link from "next/link"
import { Navbar } from "@/components/navbar"
import { AvatarUploader } from "@/components/avatar-uploader"
import { ProfileHeader, type ProfileData } from "@/components/profile-header"
import { ReviewList } from "@/components/review-row"
import { getUser } from "@/lib/auth"
import { queryOne } from "@/lib/db"
import { getUserReviews } from "@/lib/actions"

export const dynamic = "force-dynamic"
export const metadata = { title: "Mi perfil" }

export default async function ProfilePage() {
  const user = await getUser()
  if (!user) redirect("/login")

  const profile = await queryOne<ProfileData>(
    "SELECT id, username::text, display_name, avatar_url, created_at, followers_count, following_count FROM profiles WHERE id = $1",
    [user.id]
  )
  if (!profile) redirect("/login")
  const reviews = await getUserReviews(user.id)
  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : null

  return (
    <div className="min-h-[100dvh]">
      <Navbar />
      <main className="container-rv max-w-4xl pb-20 pt-8 md:pt-12">
        <ProfileHeader
          profile={profile}
          reviewCount={reviews.length}
          avgRating={avg}
          avatar={<AvatarUploader currentAvatarUrl={profile.avatar_url} displayName={profile.display_name || profile.username} />}
          action={
            <div className="flex gap-2">
              <Link
                href="/settings"
                className="inline-flex h-9 items-center rounded-lg border border-input bg-card px-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Ajustes
              </Link>
              <Link
                href={`/profile/${profile.username}`}
                className="inline-flex h-9 items-center rounded-lg border border-input bg-card px-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Ver perfil público
              </Link>
            </div>
          }
        />

        <section className="pt-8">
          <p className="eyebrow">Historial</p>
          <h2 className="mt-2 text-xl font-semibold tracking-[-0.02em]">Tus reseñas</h2>
          {reviews.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
              <p className="font-medium">Aún no has reseñado ningún set.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Busca uno en{" "}
                <Link href="/discovery" className="text-foreground underline-offset-4 hover:underline">
                  Descubrir
                </Link>{" "}
                y ponle nota.
              </p>
            </div>
          ) : (
            <div className="mt-4">
              <ReviewList items={reviews} showUser={false} />
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
