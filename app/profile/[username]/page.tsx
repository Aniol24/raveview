import { notFound } from "next/navigation"
import { Navbar } from "@/components/navbar"
import FollowButton from "@/components/follow-button"
import { ProfileHeader, type ProfileData } from "@/components/profile-header"
import { ReviewList } from "@/components/review-row"
import { getUser } from "@/lib/auth"
import { queryOne } from "@/lib/db"
import { getUserReviews } from "@/lib/actions"

export const dynamic = "force-dynamic"

async function load(username: string) {
  return queryOne<ProfileData>(
    "SELECT id, username::text, display_name, avatar_url, created_at, followers_count, following_count FROM profiles WHERE username = $1",
    [username]
  )
}

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params
  const p = await load(decodeURIComponent(username))
  return { title: p ? `${p.display_name || p.username} (@${p.username})` : "Perfil no encontrado" }
}

export default async function PublicProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params
  const [currentUser, profile] = await Promise.all([getUser(), load(decodeURIComponent(username))])
  if (!profile) notFound()

  const reviews = await getUserReviews(profile.id)
  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : null
  const isMe = currentUser?.id === profile.id
  const isFollowing =
    currentUser && !isMe
      ? !!(await queryOne("SELECT 1 FROM follows WHERE follower_id = $1 AND following_id = $2", [currentUser.id, profile.id]))
      : false
  const name = profile.display_name || profile.username


  return (
    <div className="min-h-[100dvh]">
      <Navbar />
      <main className="container-rv max-w-4xl pb-20 pt-8 md:pt-12">
        <ProfileHeader
          profile={profile}
          reviewCount={reviews.length}
          avgRating={avg}
          action={currentUser && !isMe ? <FollowButton targetUserId={profile.id} isFollowingInitial={isFollowing} /> : null}
        />

        <section className="pt-8">
          <p className="eyebrow">Historial</p>
          <h2 className="mt-2 text-xl font-semibold tracking-[-0.02em]">Reseñas de {name}</h2>
          {reviews.length === 0 ? (
            <p className="mt-5 rounded-2xl border border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">
              {name} todavía no ha reseñado ningún set.
            </p>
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
