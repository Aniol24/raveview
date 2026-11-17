import { readFile } from "node:fs/promises"
import path from "node:path"
import { AVATAR_DIR } from "@/lib/uploads"

const TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp", gif: "image/gif" }

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  const m = /^([0-9a-f-]{36})\.(png|jpg|webp|gif)$/.exec(file)
  if (!m) return new Response("Not found", { status: 404 })
  try {
    const data = await readFile(path.join(AVATAR_DIR, file))
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": TYPES[m[2]],
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'",
      },
    })
  } catch {
    return new Response("Not found", { status: 404 })
  }
}
