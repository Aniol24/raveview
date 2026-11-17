"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Home, Compass, Users, Plus, LogOut, User, Search, Settings } from "lucide-react"
import { getMe, logout, type Me } from "@/lib/actions"
import { Logo } from "@/components/logo"
import { UserAvatar } from "@/components/user-avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

const LINKS = [
  { href: "/", label: "Inicio", icon: Home },
  { href: "/discovery", label: "Descubrir", icon: Compass },
  { href: "/friends", label: "Amigos", icon: Users },
]

const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/")

export function Navbar() {
  const router = useRouter()
  const pathname = usePathname()
  const [me, setMe] = useState<Me | null>(null)
  const [loaded, setLoaded] = useState(false)

  // Se recarga al cambiar de ruta (p. ej. tras login/logout, que redirigen)
  useEffect(() => {
    let cancelled = false
    getMe()
      .then((m) => !cancelled && setMe(m))
      .catch(() => !cancelled && setMe(null))
      .finally(() => !cancelled && setLoaded(true))
    return () => {
      cancelled = true
    }
  }, [pathname])

  const onLogout = async () => {
    await logout().catch(() => {})
    setMe(null)
    router.push("/login")
    router.refresh()
  }

  const name = me?.display_name || me?.username || ""

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/65">
        <div className="container-rv flex h-14 items-center gap-6 md:h-16">
          <Link href="/" className="shrink-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Raveview, inicio">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Principal">
            {LINKS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={isActive(pathname, href) ? "page" : undefined}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm transition-colors",
                  isActive(pathname, href)
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-white/[0.04]"
                )}
              >
                {label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/discovery"
              className="hidden h-9 w-56 items-center gap-2 rounded-lg border border-input bg-card px-3 text-sm text-ash transition-colors hover:border-white/20 hover:text-muted-foreground lg:flex"
            >
              <Search className="h-4 w-4" />
              Buscar sets o artistas
            </Link>

            {me?.is_admin ? (
              <Link
                href="/set/new"
                className="hidden h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground transition active:translate-y-px md:inline-flex"
              >
                <Plus className="h-4 w-4" />
                Añadir set
              </Link>
            ) : null}

            {!loaded ? (
              <div className="h-8 w-8 rounded-full bg-muted" />
            ) : me ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  className="rounded-full outline-none ring-offset-2 ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label="Menú de usuario"
                >
                  <UserAvatar name={name} src={me.avatar_url} className="h-8 w-8" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="font-normal">
                    <div className="truncate text-sm font-medium">{name}</div>
                    <div className="truncate font-mono text-xs text-muted-foreground">@{me.username}</div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/profile">
                      <User className="h-4 w-4" /> Mi perfil
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/settings">
                      <Settings className="h-4 w-4" /> Ajustes y acceso
                    </Link>
                  </DropdownMenuItem>
                  {me.is_admin ? (
                    <DropdownMenuItem asChild className="md:hidden">
                      <Link href="/set/new">
                        <Plus className="h-4 w-4" /> Añadir set
                      </Link>
                    </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={onLogout}>
                    <LogOut className="h-4 w-4" /> Cerrar sesión
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-9 items-center rounded-lg border border-input bg-card px-3.5 text-sm font-medium transition-colors hover:bg-muted"
              >
                Entrar
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Barra de pestañas inferior (móvil) */}
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
      >
        <div className="grid h-16 grid-cols-4">
          {[...LINKS, { href: me ? "/profile" : "/login", label: me ? "Perfil" : "Entrar", icon: User }].map(
            ({ href, label, icon: Icon }) => {
              const active = isActive(pathname, href)
              return (
                <Link
                  key={label}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 text-[11px] transition-colors",
                    active ? "text-foreground" : "text-ash"
                  )}
                >
                  <Icon className={cn("h-5 w-5", active && "text-primary")} strokeWidth={active ? 2.2 : 1.8} />
                  {label}
                </Link>
              )
            }
          )}
        </div>
      </nav>
    </>
  )
}
