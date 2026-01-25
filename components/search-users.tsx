"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { supabaseBrowser } from "@/lib/supabase-client"
import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

type UserRow = {
  id: string
  username: string | null
  display_name: string | null
  avatar_url: string | null
}

export default function SearchUsers({ currentUserId }: { currentUserId: string }) {
  const [q, setQ] = useState("")
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<UserRow[]>([])
  const [activeIndex, setActiveIndex] = useState(-1)

  const wrapRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const trimmed = q.trim()
  const canSearch = trimmed.length >= 2

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (!wrapRef.current) return
      if (!wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", onClickOutside)
    return () => document.removeEventListener("mousedown", onClickOutside)
  }, [])

  useEffect(() => {
    if (!canSearch) {
      setResults([])
      setOpen(false)
      setActiveIndex(-1)
      return
    }

    const t = setTimeout(async () => {
      setLoading(true)
      try {
        const pattern = `%${trimmed}%`

        const { data, error } = await supabaseBrowser
          .from("profiles")
          .select("id, username, display_name, avatar_url")
          .or(`username.ilike.${pattern},display_name.ilike.${pattern}`)
          .neq("id", currentUserId)
          .limit(8)

        if (error) throw error
        setResults((data ?? []) as UserRow[])
        setOpen(true)
        setActiveIndex(-1)
      } catch {
        setResults([])
        setOpen(true)
      } finally {
        setLoading(false)
      }
    }, 250)

    return () => clearTimeout(t)
  }, [trimmed, canSearch, currentUserId])

  const hint = useMemo(() => {
    if (!trimmed) return "Busca por nombre o usuario…"
    if (!canSearch) return "Escribe al menos 2 caracteres…"
    return null
  }, [trimmed, canSearch])

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open) return

    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActiveIndex((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActiveIndex((i) => Math.max(i - 1, 0))
    } else if (e.key === "Enter") {
      if (activeIndex >= 0 && results[activeIndex]) {
        const u = results[activeIndex]
        const href = u.username ? `/profile/${u.username}` : `/profile/${u.id}`
        window.location.href = href
      }
    } else if (e.key === "Escape") {
      setOpen(false)
    }
  }

  return (
    <div ref={wrapRef} className="relative w-full max-w-xl">
      <div className="relative">
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => {
            if (results.length > 0 || hint) setOpen(true)
          }}
          onKeyDown={onKeyDown}
          placeholder="Buscar amigos…"
          className={cn(
            "w-full rounded-md border bg-background px-3 py-2 text-sm outline-none",
            "focus:ring-2 focus:ring-primary/30"
          )}
          aria-expanded={open}
          aria-controls="search-users-dropdown"
        />

        {loading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
            Buscando…
          </div>
        )}
      </div>

      {open && (
        <div
          id="search-users-dropdown"
          className={cn(
            "absolute z-50 mt-2 w-full overflow-hidden rounded-md border bg-popover shadow-lg",
            "max-h-80"
          )}
        >
          {/* Hint */}
          {hint && (
            <div className="px-3 py-2 text-xs text-muted-foreground">{hint}</div>
          )}

          {/* Results */}
          {!hint && results.length === 0 ? (
            <div className="px-3 py-2 text-xs text-muted-foreground">
              No hay resultados.
            </div>
          ) : (
            <ul className="max-h-80 overflow-auto py-1">
              {results.map((u, idx) => {
                const name = u.display_name ?? u.username ?? "Usuario"
                const sub = u.username ? `@${u.username}` : u.id.slice(0, 8)
                const href = u.username ? `/profile/${u.username}` : `/profile/${u.id}`

                return (
                  <li key={u.id}>
                    <Link
                      href={href}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2 text-sm",
                        "hover:bg-muted/60",
                        idx === activeIndex && "bg-muted/60"
                      )}
                      onClick={() => {
                        setOpen(false)
                        setQ("")
                      }}
                      onMouseEnter={() => setActiveIndex(idx)}
                    >
                      <Avatar className="h-7 w-7">
                        <AvatarImage src={u.avatar_url ?? ""} alt={name} />
                        <AvatarFallback>{name.slice(0, 2).toUpperCase()}</AvatarFallback>
                      </Avatar>

                      <div className="min-w-0">
                        <div className="truncate font-medium">{name}</div>
                        <div className="truncate text-xs text-muted-foreground">{sub}</div>
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}