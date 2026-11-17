"use client"

import { useEffect, useState } from "react"
import { Fingerprint, Loader2 } from "lucide-react"
import { browserSupportsWebAuthn, startAuthentication } from "@simplewebauthn/browser"
import { passkeyLoginOptions, passkeyLoginVerify } from "@/lib/passkey-actions"

export function PasskeyButton({ onError, onSuccess }: { onError: (m: string | null) => void; onSuccess: () => void }) {
  const [supported, setSupported] = useState(true)
  const [busy, setBusy] = useState(false)
  useEffect(() => setSupported(browserSupportsWebAuthn()), [])
  if (!supported) return null

  const go = async () => {
    onError(null)
    setBusy(true)
    try {
      const o = await passkeyLoginOptions()
      if ("error" in o && o.error) return onError(o.error)
      const resp = await startAuthentication({ optionsJSON: o.options! })
      const r = await passkeyLoginVerify(resp)
      if (r.error) return onError(r.error)
      onSuccess()
    } catch (e: any) {
      if (e?.name !== "NotAllowedError" && e?.name !== "AbortError") onError("No se pudo usar la passkey en este dispositivo.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      onClick={go}
      disabled={busy}
      className="flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-input bg-card text-[15px] font-medium transition-colors hover:bg-muted active:translate-y-px disabled:opacity-60"
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Fingerprint className="h-[18px] w-[18px] text-primary" />}
      Entrar con passkey
    </button>
  )
}
