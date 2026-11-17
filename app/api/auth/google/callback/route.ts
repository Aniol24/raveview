import { NextResponse } from "next/server"
import { query, queryOne } from "@/lib/db"
import { appUrl, createSession, createUser, getUser, googleEnabled, takeTempCookie } from "@/lib/auth"
import { exchangeGoogleCode, GOOGLE_STATE_COOKIE } from "@/lib/google"

type State = { state: string; nonce: string; verifier: string; next: string; link: string | null }

const fail = (code: string, toSettings = false) =>
  NextResponse.redirect(`${appUrl()}${toSettings ? "/settings" : "/login"}?error=${code}`)

export async function GET(req: Request) {
  if (!googleEnabled()) return fail("google_off")
  const url = new URL(req.url)
  const st = await takeTempCookie<State>(GOOGLE_STATE_COOKIE, "/api/auth/google")

  if (url.searchParams.get("error")) return fail("google_cancel", !!st?.link)
  const code = url.searchParams.get("code")
  if (!st || !code || url.searchParams.get("state") !== st.state) return fail("google_state")

  let g
  try {
    g = await exchangeGoogleCode(code, st.verifier, st.nonce)
  } catch {
    return fail("google_fail", !!st.link)
  }
  if (!g.emailVerified) return fail("google_unverified", !!st.link)

  const linked = await queryOne<{ user_id: string }>(
    "SELECT user_id FROM oauth_accounts WHERE provider = 'google' AND provider_user_id = $1",
    [g.sub]
  )

  /* ── Vincular a la cuenta actual (desde Ajustes) ── */
  if (st.link) {
    const me = await getUser()
    if (!me || me.id !== st.link) return fail("google_state")
    if (linked && linked.user_id !== me.id) return fail("google_taken", true)
    if (!linked) {
      const other = await queryOne<{ id: string }>("SELECT id FROM users WHERE email = $1 AND id <> $2", [g.email, me.id])
      if (other) return fail("google_email_taken", true)
      await query(
        `INSERT INTO oauth_accounts (provider, provider_user_id, user_id, email) VALUES ('google', $1, $2, $3)
         ON CONFLICT (provider, user_id) DO UPDATE SET provider_user_id = EXCLUDED.provider_user_id, email = EXCLUDED.email`,
        [g.sub, me.id, g.email]
      )
    }
    return NextResponse.redirect(`${appUrl()}/settings?ok=google_linked`)
  }

  /* ── Entrar / registrarse ── */
  let userId = linked?.user_id ?? null

  if (!userId) {
    const existing = await queryOne<{ id: string; email_verified: boolean; password_hash: string | null }>(
      "SELECT id, email_verified, password_hash FROM users WHERE email = $1",
      [g.email]
    )
    if (existing) {
      const otherGoogle = await queryOne("SELECT 1 FROM oauth_accounts WHERE provider = 'google' AND user_id = $1", [existing.id])
      if (otherGoogle) return fail("google_taken")
      // Mismo email que una cuenta existente: Google demuestra que el email es tuyo → se vincula.
      // Si la cuenta nunca se verificó, alguien pudo crearla con tu email: se anulan su contraseña,
      // passkeys y sesiones para que solo quede el acceso con Google.
      if (!existing.email_verified) {
        await query("UPDATE users SET password_hash = NULL WHERE id = $1", [existing.id])
        await query("DELETE FROM passkeys WHERE user_id = $1", [existing.id])
        await query("DELETE FROM sessions WHERE user_id = $1", [existing.id])
      }
      userId = existing.id
    } else {
      userId = await createUser({
        email: g.email,
        passwordHash: null,
        displayName: g.name,
        emailVerified: true,
        avatarUrl: g.picture,
      })
    }
    await query(
      "INSERT INTO oauth_accounts (provider, provider_user_id, user_id, email) VALUES ('google', $1, $2, $3) ON CONFLICT DO NOTHING",
      [g.sub, userId, g.email]
    )
  }

  await query("UPDATE users SET email_verified = true WHERE id = $1 AND email = $2", [userId, g.email])
  await createSession(userId)
  return NextResponse.redirect(`${appUrl()}${st.next || "/"}`)
}
