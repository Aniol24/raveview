export type Platform = "youtube" | "soundcloud"

export function getPlatformFromUrl(url: string): Platform {
  const u = url.toLowerCase()
  if (u.includes("youtube.com") || u.includes("youtu.be")) return "youtube"
  return "soundcloud"
}

export function formatDurationShort(sec?: number) {
  if (!sec) return undefined
  const h = Math.floor(sec / 3600)
  const m = Math.round((sec % 3600) / 60)
  return h ? `${h} h ${String(m).padStart(2, "0")} min` : `${m} min`
}

export function formatDuration(sec?: number) {
  if (!sec && sec !== 0) return undefined
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  return h
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${m}:${String(s).padStart(2, "0")}`
}

export function niceMonth(iso?: string) {
  if (!iso) return undefined
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return undefined
  return d.toLocaleDateString("es-ES", { month: "short", year: "numeric" }).replace(".", "")
}

export function niceDate(iso?: string | Date) {
  if (!iso) return undefined
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return undefined
  return d.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }).replace(".", "")
}

/** "hace 3 días", "hace 2 h"… para actividad reciente */
export function timeAgo(iso?: string | Date) {
  if (!iso) return undefined
  const d = new Date(iso).getTime()
  const s = Math.max(0, (Date.now() - d) / 1000)
  if (s < 60) return "ahora"
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`
  if (s < 86400 * 30) return `hace ${Math.floor(s / 86400)} d`
  return niceDate(iso)
}

export function getYouTubeId(url: string): string | undefined {
  try {
    const u = new URL(url)
    if (u.hostname.includes("youtu.be")) return u.pathname.slice(1) || undefined
    if (u.searchParams.get("v")) return u.searchParams.get("v") || undefined
    const parts = u.pathname.split("/")
    const maybeId = parts.pop() || parts.pop()
    if (maybeId && maybeId.length >= 10) return maybeId
  } catch { /* ignore */ }
  return undefined
}

export function getThumbnailUrl(args: {
  platform: Platform
  url: string
  thumbnailUrl?: string
}): string | undefined {
  const { platform, url, thumbnailUrl } = args
  if (thumbnailUrl) return thumbnailUrl

  if (platform === "youtube") {
    const id = getYouTubeId(url)
    if (id) {
      return `https://img.youtube.com/vi/${id}/hqdefault.jpg`
    }
  }

  return undefined
}
