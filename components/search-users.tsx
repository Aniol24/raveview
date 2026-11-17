"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { searchUsers } from "@/lib/actions"
import { cn } from "@/lib/utils"
import { Search } from "lucide-react"
import { UserAvatar } from "@/components/user-avatar"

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
        const data = await searchUsers(trimmed)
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
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ash" />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => {
            if (results.length > 0 || hint) setOpen(true)
          }}
          onKeyDown={onKeyDown}
          placeholder="Busca por nombre o @usuario"
          aria-label="Buscar personas"
          className={cn(
            "h-11 w-full rounded-xl border border-input bg-card pl-10 pr-24 text-[15px] outline-none transition placeholder:text-ash",
            "focus:border-white/25 focus:ring-2 focus:ring-ring"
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
            "absolute z-50 mt-2 w-full overflow-hidden rounded-xl border border-input bg-popover shadow-2xl shadow-black/50",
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
                        "flex items-center gap-3 px-3 py-2.5 text-sm",
                        "hover:bg-white/[0.05]",
                        idx === activeIndex && "bg-white/[0.05]"
                      )}
                      onClick={() => {
                        setOpen(false)
                        setQ("")
                      }}
                      onMouseEnter={() => setActiveIndex(idx)}
                    >
                      <UserAvatar name={name} src={u.avatar_url} className="h-8 w-8" />

                      <div className="min-w-0">
                        <div className="truncate font-medium">{name}</div>
                        <div className="truncate font-mono text-xs text-muted-foreground">{sub}</div>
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