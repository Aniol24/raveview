import "server-only"
import { createHash, randomBytes } from "node:crypto"
import { appUrl } from "@/lib/auth"

export const GOOGLE_STATE_COOKIE = "rv_google"
export const googleRedirectUri = () => `${appUrl()}/api/auth/google/callback`

export function pkcePair() {
  const verifier = randomBytes(32).toString("base64url")
  const challenge = createHash("sha256").update(verifier).digest("base64url")
  return { verifier, challenge }
}

export function googleAuthUrl(state: string, challenge: string, nonce: string) {
  const p = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: googleRedirectUri(),
    response_type: "code",
    scope: "openid email profile",
    state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  })
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`
}

export type GoogleIdentity = {
  sub: string
  email: string
  emailVerified: boolean
  name: string
  picture: string | null
}

/**
 * Canjea el código por tokens. El id_token llega directamente de Google por TLS en esta llamada
 * servidor-a-servidor, así que (según OpenID Connect §3.1.3.7) basta con validar sus claims.
 */
export async function exchangeGoogleCode(code: string, verifier: string, nonce: string): Promise<GoogleIdentity> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: googleRedirectUri(),
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
    cache: "no-store",
  })
  if (!res.ok) throw new Error(`token ${res.status}`)
  const json = (await res.json()) as { id_token?: string }
  if (!json.id_token) throw new Error("sin id_token")
  const claims = JSON.parse(Buffer.from(json.id_token.split(".")[1], "base64url").toString())

  const now = Date.now() / 1000
  if (!["https://accounts.google.com", "accounts.google.com"].includes(claims.iss)) throw new Error("iss")
  if (claims.aud !== process.env.GOOGLE_CLIENT_ID) throw new Error("aud")
  if (typeof claims.exp !== "number" || claims.exp < now) throw new Error("exp")
  if (claims.nonce !== nonce) throw new Error("nonce")
  if (!claims.sub || !claims.email) throw new Error("claims")

  return {
    sub: String(claims.sub),
    email: String(claims.email).toLowerCase(),
    emailVerified: claims.email_verified === true || claims.email_verified === "true",
    name: String(claims.name || claims.given_name || String(claims.email).split("@")[0]),
    picture: typeof claims.picture === "string" ? claims.picture : null,
  }
}
