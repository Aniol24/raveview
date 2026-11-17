"use client"
import { logout } from "@/lib/actions"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"

export function LogoutButton() {
  const router = useRouter()
  return (
    <Button variant="ghost" onClick={async () => {
      await logout()
      router.push("/login")
      router.refresh()
    }}>
      Log Out
    </Button>
  )
}
