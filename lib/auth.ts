import "server-only"
import { cookies } from "next/headers"
import { createHash, randomBytes, scrypt as _scrypt, timingSafeEqual } from "node:crypto"
import { promisify } from "node:util"
import { query, queryOne } from "@/lib/db"

const scrypt = promisify(_scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>

export const SESSION_COOKIE = "rv_session"
const SESSION_DAYS = 30

export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  const key = await scrypt(password.normalize("NFKC"), salt, 64)
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`
}

export async function verifyPassword(password: string, stored: string) {
  const [alg, saltB64, keyB64] = stored.split("$")
  if (alg !== "scrypt" || !saltB64 || !keyB64) return false
  const expected = Buffer.from(keyB64, "base64")
  const key = await scrypt(password.normalize("NFKC"), Buffer.from(saltB64, "base64"), expected.length)
  return timingSafeEqual(key, expected)
}

const tokenId = (token: string) => createHash("sha256").update(token).digest("hex")

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url")
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000)
  await query("INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, $3)", [tokenId(token), userId, expires])
  const jar = await cookies()
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  })
}

export async function destroySession() {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (token) await query("DELETE FROM sessions WHERE id = $1", [tokenId(token)])
  jar.delete(SESSION_COOKIE)
}

export type SessionUser = { id: string; email: string }

/** Usuario de la sesión actual (o null). Equivale al antiguo supabase.auth.getUser(). */
export async function getUser(): Promise<SessionUser | null> {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (!token) return null
  return queryOne<SessionUser>(
    `SELECT u.id, u.email::text AS email
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = $1 AND s.expires_at > now()`,
    [tokenId(token)]
  )
}

export async function requireUser() {
  const user = await getUser()
  if (!user) throw new Error("No estás autenticado.")
  return user
}
