"use server"

import { revalidatePath } from "next/cache"
import { query, queryOne } from "@/lib/db"
import {
  clientIp,
  currentSessionId,
  googleEnabled,
  hashPassword,
  rateLimit,
  requireUser,
  verifyPassword,
} from "@/lib/auth"

type Result = { error?: string; ok?: string }

export type AccountInfo = {
  email: string
  emailVerified: boolean
  hasPassword: boolean
  googleEnabled: boolean
  google: { email: string | null } | null
  passkeys: { id: string; name: string; createdAt: string; lastUsedAt: string | null }[]
  sessions: { id: string; userAgent: string | null; createdAt: string; lastSeenAt: string; current: boolean }[]
  profile: { username: string; displayName: string | null }
}

export async function getAccount(): Promise<AccountInfo> {
  const user = await requireUser()
  const sid = await currentSessionId()
  const [u, google, passkeys, sessions, profile] = await Promise.all([
    queryOne<{ email: string; email_verified: boolean; has_password: boolean }>(
      "SELECT email::text, email_verified, password_hash IS NOT NULL AS has_password FROM users WHERE id = $1",
      [user.id]
    ),
    queryOne<{ email: string | null }>("SELECT email FROM oauth_accounts WHERE user_id = $1 AND provider = 'google'", [user.id]),
    query("SELECT id, name, created_at, last_used_at FROM passkeys WHERE user_id = $1 ORDER BY created_at", [user.id]),
    query(
      "SELECT id, user_agent, created_at, last_seen_at FROM sessions WHERE user_id = $1 AND expires_at > now() ORDER BY last_seen_at DESC",
      [user.id]
    ),
    queryOne<{ username: string; display_name: string | null }>(
      "SELECT username::text, display_name FROM profiles WHERE id = $1",
      [user.id]
    ),
  ])
  return {
    email: u!.email,
    emailVerified: u!.email_verified,
    hasPassword: u!.has_password,
    googleEnabled: googleEnabled(),
    google,
    passkeys: passkeys.map((p) => ({
      id: p.id,
      name: p.name,
      createdAt: new Date(p.created_at).toISOString(),
      lastUsedAt: p.last_used_at ? new Date(p.last_used_at).toISOString() : null,
    })),
    sessions: sessions.map((s) => ({
      id: s.id,
      userAgent: s.user_agent,
      createdAt: new Date(s.created_at).toISOString(),
      lastSeenAt: new Date(s.last_seen_at).toISOString(),
      current: s.id === sid,
    })),
    profile: { username: profile!.username, displayName: profile!.display_name },
  }
}

/** Nº de formas de entrar que tiene la cuenta (para no dejarla sin acceso). */
async function methodCount(userId: string) {
  const r = await queryOne<{ n: number }>(
    `SELECT (CASE WHEN u.password_hash IS NOT NULL THEN 1 ELSE 0 END)
          + (SELECT count(*) FROM oauth_accounts o WHERE o.user_id = u.id)
          + (SELECT count(*) FROM passkeys p WHERE p.user_id = u.id) AS n
       FROM users u WHERE u.id = $1`,
    [userId]
  )
  return Number(r?.n ?? 0)
}

/* ───────── Perfil ───────── */

export async function updateProfile(displayName: string, username: string): Promise<Result> {
  const user = await requireUser()
  displayName = String(displayName).trim().slice(0, 60)
  username = String(username).trim().toLowerCase().replace(/^@/, "")
  if (displayName.length < 2) return { error: "El nombre debe tener al menos 2 caracteres." }
  if (!/^[a-z0-9_.]{3,30}$/.test(username)) {
    return { error: "El usuario solo puede tener letras minúsculas, números, «_» y «.» (3–30 caracteres)." }
  }
  const taken = await queryOne("SELECT 1 FROM profiles WHERE username = $1 AND id <> $2", [username, user.id])
  if (taken) return { error: `@${username} ya está cogido.` }
  await query("UPDATE profiles SET display_name = $1, username = $2 WHERE id = $3", [displayName, username, user.id])
  revalidatePath("/", "layout")
  return { ok: "Perfil actualizado." }
}

/* ───────── Contraseña ───────── */

export async function changePassword(current: string, next: string): Promise<Result> {
  const user = await requireUser()
  if (!rateLimit(`pw:${user.id}:${await clientIp()}`, 10, 15 * 60_000)) {
    return { error: "Demasiados intentos. Espera unos minutos." }
  }
  next = String(next)
  if (next.length < 8) return { error: "La nueva contraseña debe tener al menos 8 caracteres." }
  if (next.length > 200) return { error: "Contraseña demasiado larga." }
  const u = await queryOne<{ password_hash: string | null }>("SELECT password_hash FROM users WHERE id = $1", [user.id])
  if (u?.password_hash && !(await verifyPassword(String(current), u.password_hash))) {
    return { error: "La contraseña actual no es correcta." }
  }
  await query("UPDATE users SET password_hash = $1 WHERE id = $2", [await hashPassword(next), user.id])
  // Por seguridad, se cierran las demás sesiones
  await query("DELETE FROM sessions WHERE user_id = $1 AND id <> $2", [user.id, await currentSessionId()])
  revalidatePath("/settings")
  return { ok: u?.password_hash ? "Contraseña cambiada. Se han cerrado tus otras sesiones." : "Contraseña creada." }
}

/* ───────── Métodos de acceso ───────── */

export async function deletePasskey(id: string): Promise<Result> {
  const user = await requireUser()
  const own = await queryOne("SELECT 1 FROM passkeys WHERE id = $1 AND user_id = $2", [id, user.id])
  if (!own) return { error: "Passkey no encontrada." }
  if ((await methodCount(user.id)) <= 1) {
    return { error: "Es tu única forma de entrar. Añade una contraseña o vincula Google antes de borrarla." }
  }
  await query("DELETE FROM passkeys WHERE id = $1 AND user_id = $2", [id, user.id])
  revalidatePath("/settings")
  return { ok: "Passkey eliminada." }
}

export async function unlinkGoogle(): Promise<Result> {
  const user = await requireUser()
  if ((await methodCount(user.id)) <= 1) {
    return { error: "Google es tu única forma de entrar. Crea una contraseña o añade una passkey antes." }
  }
  await query("DELETE FROM oauth_accounts WHERE user_id = $1 AND provider = 'google'", [user.id])
  revalidatePath("/settings")
  return { ok: "Google desvinculado." }
}

/* ───────── Sesiones ───────── */

export async function endSession(id: string): Promise<Result> {
  const user = await requireUser()
  if (id === (await currentSessionId())) return { error: "Para cerrar esta sesión usa «Cerrar sesión»." }
  await query("DELETE FROM sessions WHERE id = $1 AND user_id = $2", [id, user.id])
  revalidatePath("/settings")
  return { ok: "Sesión cerrada." }
}

export async function endOtherSessions(): Promise<Result> {
  const user = await requireUser()
  await query("DELETE FROM sessions WHERE user_id = $1 AND id <> $2", [user.id, await currentSessionId()])
  revalidatePath("/settings")
  return { ok: "Se han cerrado las demás sesiones." }
}
