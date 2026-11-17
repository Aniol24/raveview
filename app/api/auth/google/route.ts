import { NextResponse } from "next/server"
import { randomBytes } from "node:crypto"
import { appUrl, clientIp, getUser, googleEnabled, rateLimit, setTempCookie } from "@/lib/auth"
import { GOOGLE_STATE_COOKIE, googleAuthUrl, pkcePair } from "@/lib/google"

const safeNext = (n: string | null) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/")

/** Inicia el login con Google. `?link=1` vincula Google a la cuenta con la que ya estás dentro. */
export async function GET(req: Request) {
  const url = new URL(req.url)
  if (!googleEnabled()) return NextResponse.redirect(`${appUrl()}/login?error=google_off`)
  if (!rateLimit(`google:${await clientIp()}`, 30, 15 * 60_000)) {
    return NextResponse.redirect(`${appUrl()}/login?error=rate`)
  }

  const link = url.searchParams.get("link") === "1"
  const linkUser = link ? await getUser() : null
  if (link && !linkUser) return NextResponse.redirect(`${appUrl()}/login`)

  const state = randomBytes(16).toString("base64url")
  const nonce = randomBytes(16).toString("base64url")
  const { verifier, challenge } = pkcePair()
  await setTempCookie(
    GOOGLE_STATE_COOKIE,
    { state, nonce, verifier, next: safeNext(url.searchParams.get("next")), link: linkUser?.id ?? null },
    10,
    "/api/auth/google"
  )
  return NextResponse.redirect(googleAuthUrl(state, challenge, nonce))
}
