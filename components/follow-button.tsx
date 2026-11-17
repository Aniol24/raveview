"use client"

import { useState, useTransition } from "react"
import { setFollow } from "@/lib/actions"
import { Button } from "@/components/ui/button"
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
      if (!error) {
        setIsFollowing(next)
        router.refresh()
      }
    })
  }

  return (
    <Button
      variant={isFollowing ? "secondary" : "default"}
      onClick={toggleFollow}
      disabled={isPending}
    >
      {isPending ? "..." : isFollowing ? "Siguiendo" : "Seguir"}
    </Button>
  )
}
