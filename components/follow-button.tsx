"use client"

import { useState, useTransition } from "react"
import { setFollow } from "@/lib/actions"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { useRouter } from "next/navigation"

export default function FollowButton({
  targetUserId,
  isFollowingInitial,
}: {
  targetUserId: string
  isFollowingInitial: boolean
}) {
  const router = useRouter()
  const [isFollowing, setIsFollowing] = useState(isFollowingInitial)
  const [isPending, startTransition] = useTransition()

  const toggleFollow = () => {
    startTransition(async () => {
      const next = !isFollowing
      const { error } = await setFollow(targetUserId, next)
      if (error) return void toast.error(error)
      setIsFollowing(next)
      toast(next ? "Siguiendo" : "Has dejado de seguir", {
        description: next ? "Verás sus reseñas en Amigos." : undefined,
      })
      router.refresh()
    })
  }

  return (
    <button
      type="button"
      onClick={toggleFollow}
      disabled={isPending}
      aria-pressed={isFollowing}
      className={cn(
        "press group inline-flex h-9 min-w-[112px] items-center justify-center gap-1.5 rounded-lg px-4 text-sm font-medium disabled:opacity-60",
        isFollowing
          ? "border border-input bg-card text-foreground hover:border-destructive/40 hover:text-destructive"
          : "bg-primary text-primary-foreground"
      )}
    >
      {isPending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : isFollowing ? (
        <>
          <span className="group-hover:hidden">Siguiendo</span>
          <span className="hidden group-hover:inline">Dejar de seguir</span>
        </>
      ) : (
        "Seguir"
      )}
    </button>
  )
}
