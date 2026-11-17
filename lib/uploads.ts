import path from "node:path"

export const AVATAR_DIR = process.env.UPLOADS_DIR
  ? path.join(process.env.UPLOADS_DIR, "avatars")
  : path.join(process.cwd(), "uploads", "avatars")
