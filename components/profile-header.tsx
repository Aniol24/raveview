import type React from "react"
import { niceDate } from "@/lib/platform"
import { UserAvatar } from "@/components/user-avatar"

export type ProfileData = {
  id: string
  username: string
  display_name: string | null
  avatar_url: string | null
  created_at: string | Date
  followers_count: number
  following_count: number
}

export function ProfileHeader({
  profile,
  reviewCount,
  avgRating,
  avatar,
  action,
}: {
  profile: ProfileData
  reviewCount: number
  avgRating: number | null
  avatar?: React.ReactNode
  action?: React.ReactNode
}) {
  const name = profile.display_name || profile.username
  const stats = [
    { label: reviewCount === 1 ? "reseña" : "reseñas", value: reviewCount },
    { label: "seguidores", value: profile.followers_count },
    { label: "siguiendo", value: profile.following_count },
    ...(avgRating != null ? [{ label: "nota media", value: avgRating.toFixed(1) }] : []),
  ]

  return (
    <header className="flex flex-col gap-6 border-b border-border pb-8 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-center gap-5">
        {avatar ?? <UserAvatar name={name} src={profile.avatar_url} className="h-20 w-20 text-xl sm:h-24 sm:w-24" />}
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">{name}</h1>
          <p className="mt-1 font-mono text-sm text-muted-foreground">@{profile.username}</p>
          <p className="mt-1 text-xs text-ash">Miembro desde {niceDate(profile.created_at)}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
        <dl className="flex gap-6 sm:gap-8">
          {stats.map((s) => (
            <div key={s.label}>
              <dd className="font-mono text-xl tabular">{s.value}</dd>
              <dt className="mt-0.5 text-xs text-muted-foreground">{s.label}</dt>
            </div>
          ))}
        </dl>
        {action}
      </div>
    </header>
  )
}
