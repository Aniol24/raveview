import Link from "next/link"
import { MapPin } from "lucide-react"
import type { ActivityItem } from "@/lib/actions"
import { RatingChip } from "@/components/rating"
import { SetThumb } from "@/components/set-thumb"
import { UserAvatar } from "@/components/user-avatar"
import { timeAgo } from "@/lib/platform"
import { cn } from "@/lib/utils"

export function WasThere({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border border-primary/25 bg-primary/10 px-1.5 py-0.5 text-[11px] font-medium text-primary",
        className
      )}
    >
      <MapPin className="h-3 w-3" /> Estuvo allí
    </span>
  )
}

/**
 * Fila de actividad: carátula del set + quién lo ha puntuado + comentario.
 * `showUser=false` en el perfil (ya sabemos de quién es).
 */
export function ReviewRow({ item, showUser = true }: { item: ActivityItem; showUser?: boolean }) {
  const name = item.user.displayName || item.user.username
  return (
    <article className="group relative flex gap-4 py-5">
      <Link href={`/set/${item.set.id}`} className="shrink-0" tabIndex={-1} aria-hidden>
        <SetThumb set={item.set} className="h-16 w-16 sm:h-[72px] sm:w-[72px]" sizes="72px" />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={`/set/${item.set.id}`}
              className="line-clamp-1 text-[0.95rem] font-medium tracking-[-0.01em] hover:underline underline-offset-4"
            >
              {item.set.title}
            </Link>
            <p className="truncate text-sm text-muted-foreground">{item.set.artist}</p>
          </div>
          <RatingChip value={item.rating} size="md" className="shrink-0 pt-0.5" />
        </div>

        {item.comment ? (
          <p className="mt-2 line-clamp-3 max-w-[65ch] text-sm leading-relaxed text-foreground/85">{item.comment}</p>
        ) : null}

        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          {showUser ? (
            <Link href={`/profile/${item.user.username}`} className="inline-flex items-center gap-1.5 hover:text-foreground">
              <UserAvatar name={name} src={item.user.avatarUrl} className="h-5 w-5 text-[9px]" />
              <span className="font-medium text-foreground/90">{name}</span>
            </Link>
          ) : null}
          {showUser ? <span className="text-ash">·</span> : null}
          <time className="font-mono tabular" dateTime={item.createdAt}>
            {timeAgo(item.createdAt)}
          </time>
          {item.wasPresent ? <WasThere /> : null}
        </div>
      </div>
    </article>
  )
}

export function ReviewList({ items, showUser = true }: { items: ActivityItem[]; showUser?: boolean }) {
  return (
    <div className="min-w-0 divide-y divide-border border-y border-border">
      {items.map((it) => (
        <ReviewRow key={it.id} item={it} showUser={showUser} />
      ))}
    </div>
  )
}
