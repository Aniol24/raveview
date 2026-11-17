"use client"

import type React from "react"
import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Check, Fingerprint, KeyRound, Laptop, Loader2, Smartphone, Trash2 } from "lucide-react"
import { browserSupportsWebAuthn, startRegistration } from "@simplewebauthn/browser"
import {
  changePassword,
  deletePasskey,
  endOtherSessions,
  endSession,
  unlinkGoogle,
  updateProfile,
} from "@/lib/account-actions"
import { passkeyRegisterOptions, passkeyRegisterVerify, renamePasskey } from "@/lib/passkey-actions"
import { niceDate, timeAgo } from "@/lib/platform"
import { cn } from "@/lib/utils"

/* ───────── Piezas comunes ───────── */

export function Notice({ kind, children, className }: { kind: "ok" | "error"; children: React.ReactNode; className?: string }) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={cn(
        "rounded-lg border px-3.5 py-2.5 text-sm",
        kind === "ok" ? "border-primary/25 bg-primary/10 text-primary" : "border-destructive/30 bg-destructive/10 text-destructive",
        className
      )}
    >
      {children}
    </p>
  )
}

const input =
  "h-11 w-full rounded-lg border border-input bg-background px-3.5 text-[15px] outline-none transition placeholder:text-ash focus:border-white/25 focus:ring-2 focus:ring-ring"
const btnPrimary =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition active:translate-y-px disabled:opacity-50"
const btnSecondary =
  "inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-input bg-background px-3 text-sm transition-colors hover:bg-muted disabled:opacity-50"

function useAction() {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null)
  const run = (fn: () => Promise<{ error?: string; ok?: string }>, after?: () => void) =>
    start(async () => {
      setMsg(null)
      try {
        const r = await fn()
        if (r.error) setMsg({ kind: "error", text: r.error })
        else {
          if (r.ok) setMsg({ kind: "ok", text: r.ok })
          after?.()
          router.refresh()
        }
      } catch {
        setMsg({ kind: "error", text: "Algo ha fallado. Inténtalo de nuevo." })
      }
    })
  return { pending, msg, setMsg, run }
}

/* ───────── Perfil ───────── */

export function ProfileSection({ username, displayName }: { username: string; displayName: string }) {
  const [name, setName] = useState(displayName)
  const [user, setUser] = useState(username)
  const { pending, msg, run } = useAction()
  const dirty = name !== displayName || user !== username

  return (
    <section aria-labelledby="profile-title">
      <h2 id="profile-title" className="text-lg font-semibold tracking-[-0.02em]">Perfil público</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          run(() => updateProfile(name, user))
        }}
        className="mt-5 grid gap-4 sm:grid-cols-2"
      >
        <label className="block">
          <span className="text-sm text-muted-foreground">Nombre</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className={cn(input, "mt-2 bg-card")} />
        </label>
        <label className="block">
          <span className="text-sm text-muted-foreground">Usuario</span>
          <span className="relative mt-2 block">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-ash">@</span>
            <input
              value={user}
              onChange={(e) => setUser(e.target.value.toLowerCase())}
              maxLength={30}
              className={cn(input, "bg-card pl-8 font-mono")}
              autoCapitalize="none"
              spellCheck={false}
            />
          </span>
        </label>
        <div className="flex items-center gap-3 sm:col-span-2">
          <button type="submit" disabled={pending || !dirty} className={btnPrimary}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Guardar
          </button>
          {msg ? <Notice kind={msg.kind} className="py-2">{msg.text}</Notice> : null}
        </div>
      </form>
    </section>
  )
}

/* ───────── Google ───────── */

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.9l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z" />
    </svg>
  )
}

function Row({ icon, title, desc, action, children }: { icon: React.ReactNode; title: string; desc: React.ReactNode; action?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="p-5">
      <div className="flex flex-wrap items-center gap-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-background">{icon}</span>
        <div className="min-w-0 flex-1">
          <p className="font-medium">{title}</p>
          <p className="text-sm text-muted-foreground">{desc}</p>
        </div>
        {action}
      </div>
      {children}
    </div>
  )
}

export function GoogleRow({ enabled, linkedEmail }: { enabled: boolean; linkedEmail: string | null }) {
  const { pending, msg, run } = useAction()
  if (!enabled && linkedEmail === null) {
    return (
      <Row icon={<GoogleIcon />} title="Google" desc="Aún no está disponible en este servidor." />
    )
  }
  return (
    <Row
      icon={<GoogleIcon />}
      title="Google"
      desc={linkedEmail !== null ? <>Vinculado{linkedEmail ? <> · <span className="font-mono">{linkedEmail}</span></> : null}</> : "Entra con un clic usando tu cuenta de Google."}
      action={
        linkedEmail !== null ? (
          <button type="button" disabled={pending} onClick={() => run(unlinkGoogle)} className={btnSecondary}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Desvincular
          </button>
        ) : (
          <a href="/api/auth/google?link=1" className={btnSecondary}>
            Vincular
          </a>
        )
      }
    >
      {msg ? <Notice kind={msg.kind} className="mt-4">{msg.text}</Notice> : null}
    </Row>
  )
}

/* ───────── Passkeys ───────── */

export function PasskeysSection({ passkeys }: { passkeys: { id: string; name: string; createdAt: string; lastUsedAt: string | null }[] }) {
  const { pending, msg, setMsg, run } = useAction()
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [editName, setEditName] = useState("")

  const add = async () => {
    setMsg(null)
    if (!browserSupportsWebAuthn()) return setMsg({ kind: "error", text: "Este navegador no admite passkeys." })
    setAdding(true)
    try {
      const o = await passkeyRegisterOptions()
      const resp = await startRegistration({ optionsJSON: o.options })
      const r = await passkeyRegisterVerify(resp, navigator.userAgent)
      if (r.error) setMsg({ kind: "error", text: r.error })
      else run(async () => ({ ok: "Passkey añadida. La próxima vez podrás entrar sin contraseña." }))
    } catch (e: any) {
      if (e?.name === "InvalidStateError") setMsg({ kind: "error", text: "Este dispositivo ya tiene una passkey registrada." })
      else if (e?.name !== "NotAllowedError" && e?.name !== "AbortError") setMsg({ kind: "error", text: "No se pudo crear la passkey." })
    } finally {
      setAdding(false)
    }
  }

  return (
    <Row
      icon={<Fingerprint className="h-5 w-5 text-primary" />}
      title="Passkeys"
      desc="Entra con Face ID, huella o el PIN del dispositivo. Sin contraseñas que recordar."
      action={
        <button type="button" onClick={add} disabled={adding} className={btnSecondary}>
          {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Añadir passkey
        </button>
      }
    >
      {passkeys.length > 0 ? (
        <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-background">
          {passkeys.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              {editing === p.id ? (
                <form
                  className="flex flex-1 gap-2"
                  onSubmit={(e) => {
                    e.preventDefault()
                    run(() => renamePasskey(p.id, editName), () => setEditing(null))
                  }}
                >
                  <input autoFocus value={editName} onChange={(e) => setEditName(e.target.value)} maxLength={40} className={cn(input, "h-9")} />
                  <button type="submit" className={btnSecondary} aria-label="Guardar nombre">
                    <Check className="h-4 w-4" />
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  className="min-w-0 flex-1 text-left"
                  onClick={() => {
                    setEditing(p.id)
                    setEditName(p.name)
                  }}
                  title="Cambiar nombre"
                >
                  <span className="block truncate text-sm">{p.name}</span>
                  <span className="block font-mono text-xs text-muted-foreground">
                    creada {niceDate(p.createdAt)} · {p.lastUsedAt ? `usada ${timeAgo(p.lastUsedAt)}` : "sin usar"}
                  </span>
                </button>
              )}
              <button
                type="button"
                disabled={pending}
                onClick={() => run(() => deletePasskey(p.id))}
                className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                aria-label={`Eliminar ${p.name}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {msg ? <Notice kind={msg.kind} className="mt-4">{msg.text}</Notice> : null}
    </Row>
  )
}

/* ───────── Contraseña ───────── */

export function PasswordSection({ hasPassword }: { hasPassword: boolean }) {
  const [open, setOpen] = useState(false)
  const [current, setCurrent] = useState("")
  const [next, setNext] = useState("")
  const [repeat, setRepeat] = useState("")
  const { pending, msg, setMsg, run } = useAction()

  return (
    <Row
      icon={<KeyRound className="h-5 w-5 text-muted-foreground" />}
      title="Contraseña"
      desc={hasPassword ? "Puedes entrar con tu email y contraseña." : "No tienes contraseña. Crea una si quieres entrar también con tu email."}
      action={
        !open ? (
          <button type="button" onClick={() => setOpen(true)} className={btnSecondary}>
            {hasPassword ? "Cambiar" : "Crear contraseña"}
          </button>
        ) : null
      }
    >
      {open ? (
        <form
          className="mt-4 grid gap-3 sm:max-w-sm"
          onSubmit={(e) => {
            e.preventDefault()
            if (next !== repeat) return setMsg({ kind: "error", text: "Las contraseñas no coinciden." })
            run(
              () => changePassword(current, next),
              () => {
                setOpen(false)
                setCurrent("")
                setNext("")
                setRepeat("")
              }
            )
          }}
        >
          {hasPassword ? (
            <input type="password" autoComplete="current-password" placeholder="Contraseña actual" value={current} onChange={(e) => setCurrent(e.target.value)} className={input} required />
          ) : null}
          <input type="password" autoComplete="new-password" placeholder="Nueva contraseña (mín. 8)" value={next} onChange={(e) => setNext(e.target.value)} className={input} minLength={8} required />
          <input type="password" autoComplete="new-password" placeholder="Repite la nueva contraseña" value={repeat} onChange={(e) => setRepeat(e.target.value)} className={input} minLength={8} required />
          <div className="flex gap-2">
            <button type="submit" disabled={pending} className={btnPrimary}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Guardar
            </button>
            <button type="button" onClick={() => setOpen(false)} className="h-10 px-3 text-sm text-muted-foreground hover:text-foreground">
              Cancelar
            </button>
          </div>
        </form>
      ) : null}
      {msg ? <Notice kind={msg.kind} className="mt-4">{msg.text}</Notice> : null}
    </Row>
  )
}

/* ───────── Sesiones ───────── */

function describeUA(ua: string | null) {
  if (!ua) return { label: "Dispositivo desconocido", mobile: false }
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Mac OS X/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "Otro"
  const br = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Navegador"
  return { label: `${br} en ${os}`, mobile: /iPhone|Android|iPad/.test(ua) }
}

export function SessionsSection({ sessions }: { sessions: { id: string; userAgent: string | null; createdAt: string; lastSeenAt: string; current: boolean }[] }) {
  const { pending, msg, run } = useAction()
  const others = sessions.filter((s) => !s.current).length

  return (
    <section aria-labelledby="sessions-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="sessions-title" className="text-lg font-semibold tracking-[-0.02em]">Sesiones abiertas</h2>
          <p className="mt-1 text-sm text-muted-foreground">Dispositivos donde tienes la sesión iniciada.</p>
        </div>
        {others > 0 ? (
          <button type="button" disabled={pending} onClick={() => run(endOtherSessions)} className={btnSecondary}>
            Cerrar las demás
          </button>
        ) : null}
      </div>
      <ul className="mt-5 divide-y divide-border rounded-2xl border border-border bg-card">
        {sessions.map((s) => {
          const d = describeUA(s.userAgent)
          const Icon = d.mobile ? Smartphone : Laptop
          return (
            <li key={s.id} className="flex items-center gap-4 px-5 py-4">
              <Icon className="h-5 w-5 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">
                  {d.label}
                  {s.current ? <span className="ml-2 rounded-md bg-primary/10 px-1.5 py-0.5 text-[11px] font-medium text-primary">Esta sesión</span> : null}
                </p>
                <p className="font-mono text-xs text-muted-foreground">
                  activa {timeAgo(s.lastSeenAt)} · iniciada {niceDate(s.createdAt)}
                </p>
              </div>
              {!s.current ? (
                <button type="button" disabled={pending} onClick={() => run(() => endSession(s.id))} className="text-sm text-muted-foreground hover:text-destructive">
                  Cerrar
                </button>
              ) : null}
            </li>
          )
        })}
      </ul>
      {msg ? <Notice kind={msg.kind} className="mt-4">{msg.text}</Notice> : null}
    </section>
  )
}
