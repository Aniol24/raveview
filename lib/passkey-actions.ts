"use server"

// Passkeys (WebAuthn): entrar sin contraseña con Face ID / huella / llave de seguridad.
// El reto se guarda en una cookie firmada de corta duración; las credenciales en la tabla `passkeys`.

import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type AuthenticatorTransport,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server"
import { revalidatePath } from "next/cache"
import { appUrl, clientIp, createSession, rateLimit, requireUser, setTempCookie, takeTempCookie } from "@/lib/auth"
import { query, queryOne } from "@/lib/db"

const CH_COOKIE = "rv_webauthn"
const rp = () => {
  const origin = appUrl()
  return { origin, rpID: new URL(origin).hostname }
}

type Result<T = object> = ({ error?: undefined } & T) | { error: string }

/* ───────── Entrar ───────── */

export async function passkeyLoginOptions() {
  if (!rateLimit(`pk:${await clientIp()}`, 30, 15 * 60_000)) return { error: "Demasiados intentos. Espera un poco." }
  const { rpID } = rp()
  // Sin allowCredentials: el navegador ofrece las passkeys (descubribles) guardadas para este sitio
  const options = await generateAuthenticationOptions({ rpID, userVerification: "preferred" })
  await setTempCookie(CH_COOKIE, { ch: options.challenge, kind: "auth" }, 5)
  return { options }
}

export async function passkeyLoginVerify(response: AuthenticationResponseJSON): Promise<Result> {
  const c = await takeTempCookie<{ ch: string; kind: string }>(CH_COOKIE)
  if (!c || c.kind !== "auth") return { error: "La solicitud ha caducado. Vuelve a intentarlo." }

  const key = await queryOne<{ id: string; user_id: string; public_key: Buffer; counter: string; transports: string[] }>(
    "SELECT id, user_id, public_key, counter, transports FROM passkeys WHERE id = $1",
    [String(response?.id ?? "")]
  )
  if (!key) return { error: "Esta passkey no está registrada en Raveview." }

  const { origin, rpID } = rp()
  try {
    const v = await verifyAuthenticationResponse({
      response,
      expectedChallenge: c.ch,
      expectedOrigin: origin,
      expectedRPID: rpID,
      credential: {
        id: key.id,
        publicKey: new Uint8Array(key.public_key),
        counter: Number(key.counter),
        transports: key.transports as AuthenticatorTransport[],
      },
      requireUserVerification: false,
    })
    if (!v.verified) return { error: "No se pudo verificar la passkey." }
    await query("UPDATE passkeys SET counter = $1, last_used_at = now() WHERE id = $2", [
      v.authenticationInfo.newCounter,
      key.id,
    ])
  } catch {
    return { error: "No se pudo verificar la passkey." }
  }
  await createSession(key.user_id)
  return {}
}

/* ───────── Registrar (usuario ya autenticado) ───────── */

export async function passkeyRegisterOptions() {
  const user = await requireUser()
  const { rpID } = rp()
  const [profile, existing] = await Promise.all([
    queryOne<{ display_name: string | null; username: string }>(
      "SELECT display_name, username::text FROM profiles WHERE id = $1",
      [user.id]
    ),
    query<{ id: string; transports: string[] }>("SELECT id, transports FROM passkeys WHERE user_id = $1", [user.id]),
  ])
  const options = await generateRegistrationOptions({
    rpName: "Raveview",
    rpID,
    userID: new Uint8Array(Buffer.from(user.id.replace(/-/g, ""), "hex")),
    userName: user.email,
    userDisplayName: profile?.display_name || profile?.username || user.email,
    attestationType: "none",
    excludeCredentials: existing.map((k) => ({ id: k.id, transports: k.transports as AuthenticatorTransport[] })),
    authenticatorSelection: { residentKey: "required", userVerification: "preferred" },
  })
  await setTempCookie(CH_COOKIE, { ch: options.challenge, kind: "reg", uid: user.id }, 5)
  return { options }
}

function guessDeviceName(ua: string, transports: string[] = []) {
  if (transports.includes("usb") || transports.includes("nfc")) return "Llave de seguridad"
  if (/iPhone|iPad/.test(ua)) return "iPhone / iPad"
  if (/Android/.test(ua)) return "Android"
  if (/Mac OS X/.test(ua)) return "Mac"
  if (/Windows/.test(ua)) return "Windows"
  return "Passkey"
}

export async function passkeyRegisterVerify(response: RegistrationResponseJSON, userAgent = ""): Promise<Result> {
  const user = await requireUser()
  const c = await takeTempCookie<{ ch: string; kind: string; uid: string }>(CH_COOKIE)
  if (!c || c.kind !== "reg" || c.uid !== user.id) return { error: "La solicitud ha caducado. Vuelve a intentarlo." }

  const { origin, rpID } = rp()
  try {
    const v = await verifyRegistrationResponse({
      response,
      expectedChallenge: c.ch,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: false,
    })
    if (!v.verified || !v.registrationInfo) return { error: "No se pudo registrar la passkey." }
    const cr = v.registrationInfo.credential
    const transports = (cr.transports ?? response.response.transports ?? []) as string[]
    await query(
      `INSERT INTO passkeys (id, user_id, public_key, counter, transports, name)
       VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (id) DO NOTHING`,
      [cr.id, user.id, Buffer.from(cr.publicKey), cr.counter, transports, guessDeviceName(String(userAgent), transports)]
    )
  } catch (e: any) {
    return { error: e?.message?.slice(0, 200) || "No se pudo registrar la passkey." }
  }
  revalidatePath("/settings")
  return {}
}

export async function renamePasskey(id: string, name: string): Promise<Result> {
  const user = await requireUser()
  const clean = String(name).trim().slice(0, 40)
  if (!clean) return { error: "Ponle un nombre." }
  await query("UPDATE passkeys SET name = $1 WHERE id = $2 AND user_id = $3", [clean, id, user.id])
  revalidatePath("/settings")
  return {}
}
