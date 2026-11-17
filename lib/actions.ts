"use server"

// Acciones de servidor que sustituyen a las llamadas directas a Supabase desde el navegador.
// La autorización que antes hacía RLS se hace aquí: siempre a partir del usuario de la sesión.

import { mkdir, writeFile, readdir, unlink } from "node:fs/promises"
import path from "node:path"
import { revalidatePath } from "next/cache"
import { query, queryOne } from "@/lib/db"
import {
  clientIp,
  createSession,
  createUser,
  destroySession,
  getUser,
  hashPassword,
  rateLimit,
  requireUser,
  resetRateLimit,
  verifyPassword,
} from "@/lib/auth"
import type { DjSet } from "@/lib/types"
import { AVATAR_DIR } from "@/lib/uploads"

type Result = { error?: string }

/* ───────── Auth ───────── */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function login(email: string, password: string): Promise<Result> {
  email = String(email).trim().toLowerCase()
  const ip = await clientIp()
  // 10 intentos / 15 min por IP+email, y 50 / 15 min por IP
  if (!rateLimit(`login:${ip}:${email}`, 10, 15 * 60_000) || !rateLimit(`login:${ip}`, 50, 15 * 60_000)) {
    return { error: "Demasiados intentos. Espera unos minutos y vuelve a probar." }
  }
  const user = await queryOne<{ id: string; password_hash: string | null; google: boolean }>(
    `SELECT u.id, u.password_hash,
            EXISTS (SELECT 1 FROM oauth_accounts o WHERE o.user_id = u.id AND o.provider = 'google') AS google
       FROM users u WHERE u.email = $1`,
    [email]
  )
  const ok = await verifyPassword(String(password), user?.password_hash)
  if (!user || !ok) {
    if (user && !user.password_hash && user.google) {
      return { error: "Esta cuenta usa Google para entrar. Pulsa «Continuar con Google»." }
    }
    return { error: "Email o contraseña incorrectos" }
  }
  resetRateLimit(`login:${ip}:${email}`)
  await createSession(user.id)
  return {}
}

export async function register(email: string, password: string, displayName: string): Promise<Result> {
  email = String(email).trim().toLowerCase()
  displayName = String(displayName).trim().slice(0, 60)
  if (!EMAIL_RE.test(email)) return { error: "Email inválido" }
  if (String(password).length < 8) return { error: "La contraseña debe tener al menos 8 caracteres" }
  if (String(password).length > 200) return { error: "Contraseña demasiado larga" }
  if (displayName.length < 2) return { error: "Nombre demasiado corto" }
  if (!rateLimit(`register:${await clientIp()}`, 10, 60 * 60_000)) {
    return { error: "Demasiados registros desde esta conexión. Prueba más tarde." }
  }

  const exists = await queryOne("SELECT 1 FROM users WHERE email = $1", [email])
  if (exists) return { error: "Ya existe una cuenta con ese email" }

  const id = await createUser({ email, passwordHash: await hashPassword(password), displayName })
  await createSession(id)
  return {}
}

export async function logout() {
  await destroySession()
}

/* ───────── Perfil del usuario actual ───────── */

export type Me = {
  id: string
  username: string
  display_name: string | null
  avatar_url: string | null
  is_admin: boolean
}

export async function getMe(): Promise<Me | null> {
  const user = await getUser()
  if (!user) return null
  return queryOne<Me>(
    "SELECT id, username::text, display_name, avatar_url, is_admin FROM profiles WHERE id = $1",
    [user.id]
  )
}

/* ───────── Sets ───────── */

const SET_COLS = `id, title, artist, url, platform, "durationSec", "uploadedAt", "thumbnailUrl", rating, "reviewCount"`

function toDjSet(r: any): DjSet {
  return {
    id: r.id,
    title: r.title,
    artist: r.artist,
    url: r.url,
    platform: r.platform,
    durationSec: r.durationSec ?? undefined,
    uploadedAt: r.uploadedAt ?? undefined,
    rating: r.rating ?? 0,
    reviewCount: r.reviewCount ?? 0,
    thumbnailUrl: r.thumbnailUrl ?? undefined,
  }
}

export async function getTopSets(limit = 20): Promise<DjSet[]> {
  const rows = await query(
    `SELECT ${SET_COLS} FROM dj_sets_public
      ORDER BY rating DESC, "reviewCount" DESC, "uploadedAt" DESC NULLS LAST
      LIMIT $1`,
    [Math.min(limit, 100)]
  )
  return rows.map(toDjSet)
}

export async function getRecentSets(offset: number, limit: number): Promise<DjSet[]> {
  const rows = await query(
    `SELECT ${SET_COLS} FROM dj_sets_public
      ORDER BY "uploadedAt" DESC NULLS LAST, created_at DESC
      OFFSET $1 LIMIT $2`,
    [Math.max(0, offset | 0), Math.min(limit | 0, 100)]
  )
  return rows.map(toDjSet)
}

const likePattern = (q: string) => `%${q.replace(/[\\%_]/g, (c) => "\\" + c)}%`

export type BrowseSort = "recent" | "top"
export type BrowsePlatform = "all" | "youtube" | "soundcloud"

/** Listado para Descubrir: búsqueda opcional, filtro de plataforma, orden y paginación. */
export async function browseSets(opts: {
  q?: string
  platform?: BrowsePlatform
  sort?: BrowseSort
  offset?: number
  limit?: number
}): Promise<DjSet[]> {
  const params: unknown[] = []
  const where: string[] = []
  const q = String(opts.q ?? "").trim()
  if (q.length >= 2) {
    params.push(likePattern(q))
    where.push(`(title ILIKE $${params.length} OR artist ILIKE $${params.length})`)
  }
  if (opts.platform === "youtube" || opts.platform === "soundcloud") {
    params.push(opts.platform)
    where.push(`platform = $${params.length}`)
  }
  const order =
    opts.sort === "top"
      ? `rating DESC, "reviewCount" DESC, "uploadedAt" DESC NULLS LAST`
      : `"uploadedAt" DESC NULLS LAST, created_at DESC`
  params.push(Math.max(0, (opts.offset ?? 0) | 0), Math.min(Math.max((opts.limit ?? 30) | 0, 1), 100))
  const rows = await query(
    `SELECT ${SET_COLS} FROM dj_sets_public
      ${where.length ? "WHERE " + where.join(" AND ") : ""}
      ORDER BY ${order}
      OFFSET $${params.length - 1} LIMIT $${params.length}`,
    params
  )
  return rows.map(toDjSet)
}

export type SetReview = {
  userId: string
  userName: string
  username: string
  avatarUrl: string | null
  rating: number
  comment: string
  wasPresent: boolean
  createdAt: string
}

export async function getSetWithReviews(setId: string) {
  const set = await queryOne(`SELECT ${SET_COLS} FROM dj_sets_public WHERE id::text = $1`, [setId])
  if (!set) return null
  const reviews = await query(
    `SELECT r.user_id, r.rating, r.comment, r.was_present, r.created_at,
            p.username::text, p.display_name, p.avatar_url
       FROM reviews r JOIN profiles p ON p.id = r.user_id
      WHERE r.set_id = $1
      ORDER BY r.created_at DESC`,
    [set.id]
  )
  return {
    set: toDjSet(set),
    reviews: reviews.map(
      (r): SetReview => ({
        userId: r.user_id,
        userName: r.display_name ?? r.username ?? "Anónimo",
        username: r.username,
        avatarUrl: r.avatar_url,
        rating: r.rating,
        comment: r.comment ?? "",
        wasPresent: r.was_present,
        createdAt: new Date(r.created_at).toISOString(),
      })
    ),
  }
}

/* ───────── Reseñas ───────── */

function cleanReview(input: { rating: number; comment: string; wasPresent: boolean }) {
  const rating = Math.round(Number(input.rating))
  if (!(rating >= 1 && rating <= 10)) throw new Error("La nota debe estar entre 1 y 10")
  return { rating, comment: String(input.comment ?? "").slice(0, 5000), wasPresent: !!input.wasPresent }
}

export async function upsertReview(
  setId: string,
  input: { rating: number; comment: string; wasPresent: boolean }
): Promise<Result> {
  const user = await getUser()
  if (!user) return { error: "Debes estar logueado para reseñar." }
  const r = cleanReview(input)
  await query(
    `INSERT INTO reviews (set_id, user_id, rating, comment, was_present)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (set_id, user_id)
     DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment,
                   was_present = EXCLUDED.was_present, updated_at = now()`,
    [setId, user.id, r.rating, r.comment, r.wasPresent]
  )
  revalidatePath(`/set/${setId}`)
  return {}
}

/* ───────── Seguir ───────── */

export async function setFollow(targetUserId: string, follow: boolean): Promise<Result> {
  const user = await getUser()
  if (!user) return { error: "No estás autenticado." }
  if (user.id === targetUserId) return { error: "No puedes seguirte a ti mismo." }
  if (follow) {
    await query(
      "INSERT INTO follows (follower_id, following_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
      [user.id, targetUserId]
    )
  } else {
    await query("DELETE FROM follows WHERE follower_id = $1 AND following_id = $2", [user.id, targetUserId])
  }
  return {}
}

/* ───────── Buscar usuarios ───────── */

export async function searchUsers(q: string) {
  const user = await getUser()
  return query<{ id: string; username: string; display_name: string | null; avatar_url: string | null }>(
    `SELECT id, username::text, display_name, avatar_url FROM profiles
      WHERE (username ILIKE $1 OR display_name ILIKE $1) AND id IS DISTINCT FROM $2
      ORDER BY username LIMIT 8`,
    [likePattern(String(q).trim()), user?.id ?? null]
  )
}

/* ───────── Avatar ───────── */

const AVATAR_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
}

export async function uploadAvatar(form: FormData): Promise<Result & { url?: string }> {
  const user = await requireUser()
  const file = form.get("file")
  if (!(file instanceof File)) return { error: "Archivo no válido" }
  const ext = AVATAR_TYPES[file.type]
  if (!ext) return { error: "Formato no soportado (PNG, JPG, WEBP o GIF)" }
  if (file.size > 300 * 1024) return { error: "La imagen es demasiado grande (máx 300 KB)." }

  await mkdir(AVATAR_DIR, { recursive: true })
  // borra avatares anteriores de este usuario (otras extensiones)
  for (const f of await readdir(AVATAR_DIR)) {
    if (f.startsWith(`${user.id}.`)) await unlink(path.join(AVATAR_DIR, f)).catch(() => {})
  }
  const name = `${user.id}.${ext}`
  await writeFile(path.join(AVATAR_DIR, name), Buffer.from(await file.arrayBuffer()))

  const url = `/api/avatars/${name}?v=${Date.now()}`
  await query("UPDATE profiles SET avatar_url = $1 WHERE id = $2", [url, user.id])
  revalidatePath("/profile")
  return { url }
}

/* ───────── Actividad ───────── */

export type ActivityItem = {
  id: string
  rating: number
  comment: string
  wasPresent: boolean
  createdAt: string
  user: { id: string; username: string; displayName: string | null; avatarUrl: string | null }
  set: { id: string; title: string; artist: string; url: string; platform: DjSet["platform"]; thumbnailUrl?: string }
}

function toActivity(r: any): ActivityItem {
  return {
    id: r.id,
    rating: r.rating,
    comment: r.comment ?? "",
    wasPresent: r.was_present,
    createdAt: new Date(r.created_at).toISOString(),
    user: { id: r.user_id, username: r.username, displayName: r.display_name, avatarUrl: r.avatar_url },
    set: {
      id: r.set_id,
      title: r.title,
      artist: r.artist_name,
      url: r.url,
      platform: r.platform,
      thumbnailUrl: r.thumbnail_url ?? undefined,
    },
  }
}

const ACTIVITY_SQL = `
  SELECT r.id, r.rating, r.comment, r.was_present, r.created_at, r.user_id, r.set_id,
         p.username::text, p.display_name, p.avatar_url,
         s.title, s.artist_name, s.url, s.platform, s.thumbnail_url
    FROM reviews r
    JOIN profiles p ON p.id = r.user_id
    JOIN dj_sets  s ON s.id = r.set_id`

/** Últimas reseñas con comentario de toda la comunidad. */
export async function getRecentReviews(limit = 6): Promise<ActivityItem[]> {
  const rows = await query(
    `${ACTIVITY_SQL} WHERE r.comment <> '' ORDER BY r.created_at DESC LIMIT $1`,
    [Math.min(limit, 50)]
  )
  return rows.map(toActivity)
}

/** Reseñas de un usuario. */
export async function getUserReviews(userId: string): Promise<ActivityItem[]> {
  const rows = await query(`${ACTIVITY_SQL} WHERE r.user_id = $1 ORDER BY r.created_at DESC`, [userId])
  return rows.map(toActivity)
}

/** Reseñas de la gente que sigo. */
export async function getFriendsActivity(limit = 30): Promise<ActivityItem[]> {
  const user = await getUser()
  if (!user) return []
  const rows = await query(
    `${ACTIVITY_SQL} JOIN follows f ON f.following_id = r.user_id AND f.follower_id = $1
      ORDER BY r.created_at DESC LIMIT $2`,
    [user.id, Math.min(limit, 100)]
  )
  return rows.map(toActivity)
}
