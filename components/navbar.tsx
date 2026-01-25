"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Home, Users, PlusCircle, LogOut, Menu, X, Compass } from "lucide-react"
import { supabaseBrowser } from "@/lib/supabase-client"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"


interface UserProfile {
  id: string
  display_name: string
  avatar_url?: string | null
  is_admin?: boolean
}

export function Navbar() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    let unsub: { data: { subscription: { unsubscribe: () => void } } } | null = null

    async function load() {
      setLoading(true)

      const {
        data: { user },
      } = await supabaseBrowser.auth.getUser()

      if (!user) {
        setProfile(null)
        setLoading(false)
        return
      }

      const { data: prof } = await supabaseBrowser
        .from("profiles")
        .select("id, display_name, avatar_url, is_admin")
        .eq("id", user.id)
        .maybeSingle()

      if (prof) {
        setProfile(prof)
        setLoading(false)
      } else {
        const display_name =
          (user.user_metadata as any)?.display_name ?? user.email?.split("@")[0] ?? "User"

        try {
          await supabaseBrowser.from("profiles").insert({ id: user.id, display_name })
          setProfile({ id: user.id, display_name, avatar_url: null })
        } catch {
          setProfile({ id: user.id, display_name, avatar_url: null })
        } finally {
          setLoading(false)
        }
      }
    }

    const sub = supabaseBrowser.auth.onAuthStateChange(() => load())
    unsub = sub

    load()

    return () => unsub?.data.subscription.unsubscribe()
  }, [])

  // Cierra el menú móvil al cambiar de ruta (por si navegas con Link)
  useEffect(() => {
    if (!mobileOpen) return
    const close = () => setMobileOpen(false)
    // workaround simple: cerrar en cualquier "popstate"
    window.addEventListener("popstate", close)
    return () => window.removeEventListener("popstate", close)
  }, [mobileOpen])

  const onLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {})
    await supabaseBrowser.auth.signOut().catch(() => {})
    setProfile(null)
    setMobileOpen(false)
    router.push("/login")
    router.refresh()
  }

  const closeMobile = () => setMobileOpen(false)

  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2 transition-colors hover:text-primary"
            onClick={closeMobile}
          >
            <span className="text-xl font-bold tracking-tight">RAVEVIEW</span>
          </Link>

          {loading ? (
            <div className="h-9 w-40 rounded-md bg-muted animate-pulse" />
          ) : profile ? (
            <>
              {/* DESKTOP */}
              <div className="hidden md:flex items-center gap-3">
                <Link href="/">
                  <Button variant="ghost" size="sm" className="gap-2">
                    <Home className="h-4 w-4" />
                    <span>Principal</span>
                  </Button>
                </Link>

                <Link href="/discovery">
                  <Button variant="ghost" size="sm" className="gap-2">
                    <Compass className="h-4 w-4" />
                    <span>Descubrir</span>
                  </Button>
                </Link>

                <Link href="/friends">
                  <Button variant="ghost" size="sm" className="gap-2">
                    <Users className="h-4 w-4" />
                    <span>Amigos</span>
                  </Button>
                </Link>

                {profile.is_admin && (
                  <Link href="/set/new">
                    <Button variant="ghost" size="sm" className="gap-2">
                      <PlusCircle className="h-4 w-4" />
                      <span>Nuevo set</span>
                    </Button>
                  </Link>
                )}

                <div className="flex items-center gap-3 ml-2">
                  <Link href="/profile" className="inline-flex">
                    <Avatar className="h-9 w-9 border border-border hover:ring-2 hover:ring-primary transition-all">
                      {profile.avatar_url ? (
                        <AvatarImage src={profile.avatar_url} alt={profile.display_name} />
                      ) : (
                        <AvatarFallback>
                          {profile.display_name?.[0]?.toUpperCase() ?? "U"}
                        </AvatarFallback>
                      )}
                    </Avatar>
                  </Link>

                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={onLogout}
                    aria-label="Cerrar sesión"
                  >
                    <LogOut className="h-5 w-5" />
                  </Button>
                </div>

                
                
              </div>

              {/* MOBILE */}
              <div className="flex md:hidden items-center gap-2">
                <Link href="/profile" className="inline-flex" onClick={closeMobile}>
                  <Avatar className="h-9 w-9 border border-border">
                    {profile.avatar_url ? (
                      <AvatarImage src={profile.avatar_url} alt={profile.display_name} />
                    ) : (
                      <AvatarFallback>{profile.display_name?.[0]?.toUpperCase() ?? "U"}</AvatarFallback>
                    )}
                  </Avatar>
                </Link>

                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
                  onClick={() => setMobileOpen((v) => !v)}
                >
                  {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </Button>
              </div>
            </>
          ) : (
            <Link href="/login">
              <Button variant="default" size="sm">
                Iniciar Sesión
              </Button>
            </Link>
          )}
        </div>

        {/* PANEL MOBILE (dropdown) */}
        {!loading && profile && (
          <div
            className={[
              "md:hidden overflow-hidden transition-[max-height,opacity] duration-200",
              mobileOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0",
            ].join(" ")}
          >
            <div className="pb-4 pt-2">
              <div className="grid gap-2">
                <Link href="/" onClick={closeMobile}>
                  <Button variant="ghost" className="w-full justify-start gap-2">
                    <Home className="h-4 w-4" />
                    Principal
                  </Button>
                </Link>

                <Link href="/discovery">
                  <Button variant="ghost" size="sm" className="gap-2">
                    <Compass className="h-4 w-4" />
                    <span>Descubrir</span>
                  </Button>
                </Link>

                <Link href="/friends" onClick={closeMobile}>
                  <Button variant="ghost" className="w-full justify-start gap-2">
                    <Users className="h-4 w-4" />
                    Amigos
                  </Button>
                </Link>

                {profile.is_admin && (
                  <Link href="/set/new" onClick={closeMobile}>
                    <Button variant="ghost" className="w-full justify-start gap-2">
                      <PlusCircle className="h-4 w-4" />
                      Nuevo set
                    </Button>
                  </Link>
                )}

                <div className="my-1 border-t border-border" />

                <Button
                  variant="ghost"
                  className="w-full justify-start gap-2 text-destructive hover:text-destructive"
                  onClick={onLogout}
                >
                  <LogOut className="h-4 w-4" />
                  Cerrar sesión
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}