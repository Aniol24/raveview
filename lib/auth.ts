import "server-only"
import { cookies, headers } from "next/headers"
import { createHash, createHmac, randomBytes, scrypt as _scrypt, timingSafeEqual } from "node:crypto"
import { promisify } from "node:util"
import { query, queryOne } from "@/lib/db"

const scrypt = promisify(_scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>

export const SESSION_COOKIE = "rv_session"
const SESSION_DAYS = 30
const isProd = process.env.NODE_ENV === "production"

/* ───────── Configuración ───────── */

/** URL pública de la app (https://raveview.aniol.dev en producción). */
export function appUrl() {
  return (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "")
}

export const googleEnabled = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)

function secret() {
  const s = process.env.AUTH_SECRET
  if (!s || s.length < 32) throw new Error("AUTH_SECRET no configurado (mínimo 32 caracteres)")
  return s
}

/* ───────── Contraseñas ───────── */

export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  const key = await scrypt(password.normalize("NFKC"), salt, 64)
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`
}

export async function verifyPassword(password: string, stored: string | null | undefined) {
  const [alg, saltB64, keyB64] = (stored ?? "scrypt$AAAA$AAAA").split("$")
  if (alg !== "scrypt" || !saltB64 || !keyB64) return false
  const expected = Buffer.from(keyB64, "base64")
  const key = await scrypt(password.normalize("NFKC"), Buffer.from(saltB64, "base64"), Math.max(expected.length, 16))
  return !!stored && key.length === expected.length && timingSafeEqual(key, expected)
}

/* ───────── Cookies firmadas (estado OAuth, retos WebAuthn) ───────── */

export function sign(payload: object) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url")
  const mac = createHmac("sha256", secret()).update(body).digest("base64url")
  return `${body}.${mac}`
}

export function unsign<T = any>(value: string | undefined | null): T | null {
  if (!value) return null
  const [body, mac] = value.split(".")
  if (!body || !mac) return null
  const expected = createHmac("sha256", secret()).update(body).digest()
  const got = Buffer.from(mac, "base64url")
  if (got.length !== expected.length || !timingSafeEqual(got, expected)) return null
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString())
    if (typeof data.exp === "number" && Date.now() > data.exp) return null
    return data as T
  } catch {
    return null
  }
}

export async function setTempCookie(name: string, payload: object, minutes = 10, path = "/") {
  const jar = await cookies()
  jar.set(name, sign({ ...payload, exp: Date.now() + minutes * 60_000 }), {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path,
    maxAge: minutes * 60,
  })
}

export async function takeTempCookie<T = any>(name: string, path = "/"): Promise<T | null> {
  const jar = await cookies()
  const v = unsign<T>(jar.get(name)?.value)
  jar.set(name, "", { path, maxAge: 0 })
  return v
}

/* ───────── Límite de intentos (memoria del proceso) ───────── */

const buckets = new Map<string, { n: number; reset: number }>()

export async function clientIp() {
  const h = await headers()
  return h.get("cf-connecting-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "local"
}

/** true si se permite; cuenta un intento más para `key`. */
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now()
  const b = buckets.get(key)
  if (!b || b.reset < now) {
    buckets.set(key, { n: 1, reset: now + windowMs })
    if (buckets.size > 10_000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k)
    return true
  }
  b.n++
  return b.n <= max
}

export const resetRateLimit = (key: string) => buckets.delete(key)

/* ───────── Sesiones ───────── */

export const tokenId = (token: string) => createHash("sha256").update(token).digest("hex")

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url")
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000)
  const ua = (await headers()).get("user-agent")?.slice(0, 300) ?? null
  await query("INSERT INTO sessions (id, user_id, expires_at, user_agent) VALUES ($1, $2, $3, $4)", [
    tokenId(token),
    userId,
    expires,
    ua,
  ])
  // limpieza oportunista de sesiones caducadas
  query("DELETE FROM sessions WHERE expires_at < now()").catch(() => {})
  const jar = await cookies()
  jar.set(SESSION_COOKIE, token, { httpOnly: true, secure: isProd, sameSite: "lax", path: "/", expires })
}

export async function currentSessionId() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  return token ? tokenId(token) : null
}

export async function destroySession() {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (token) await query("DELETE FROM sessions WHERE id = $1", [tokenId(token)])
  jar.delete(SESSION_COOKIE)
}

export type SessionUser = { id: string; email: string }

/** Usuario de la sesión actual (o null). */
export async function getUser(): Promise<SessionUser | null> {
  const sid = await currentSessionId()
  if (!sid) return null
  const row = await queryOne<SessionUser & { stale: boolean }>(
    `SELECT u.id, u.email::text AS email, s.last_seen_at < now() - interval '1 hour' AS stale
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = $1 AND s.expires_at > now()`,
    [sid]
  )
  if (!row) return null
  if (row.stale) query("UPDATE sessions SET last_seen_at = now() WHERE id = $1", [sid]).catch(() => {})
  return { id: row.id, email: row.email }
}

export async function requireUser() {
  const user = await getUser()
  if (!user) throw new Error("No estás autenticado.")
  return user
}

/* ───────── Alta de usuarios ───────── */

function slugify(s: string) {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9_.]+/g, "")
    .slice(0, 24)
}

export async function uniqueUsername(base: string) {
  let candidate = slugify(base)
  if (candidate.length < 3) candidate = `user${candidate}`
  for (let i = 0; i < 20; i++) {
    const name = i === 0 ? candidate : `${candidate}${Math.floor(Math.random() * 10000)}`
    const taken = await queryOne("SELECT 1 FROM profiles WHERE username = $1", [name])
    if (!taken) return name
  }
  return `user${Date.now()}`
}

/** Crea usuario + perfil. `passwordHash` null para cuentas solo-Google. */
export async function createUser(opts: {
  email: string
  passwordHash: string | null
  displayName: string
  emailVerified?: boolean
  avatarUrl?: string | null
}) {
  const username = await uniqueUsername(opts.displayName || opts.email.split("@")[0])
  const row = await queryOne<{ id: string }>(
    `WITH u AS (INSERT INTO users (email, password_hash, email_verified) VALUES ($1, $2, $3) RETURNING id)
     INSERT INTO profiles (id, username, display_name, avatar_url) SELECT id, $4, $5, $6 FROM u RETURNING id`,
    [opts.email, opts.passwordHash, !!opts.emailVerified, username, opts.displayName.slice(0, 60), opts.avatarUrl ?? null]
  )
  return row!.id
}
