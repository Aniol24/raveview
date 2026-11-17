import { redirect } from "next/navigation"
import { getUser, googleEnabled } from "@/lib/auth"
import { AuthForm } from "./auth-form"

export const metadata = { title: "Entrar" }
export const dynamic = "force-dynamic"

const ERRORS: Record<string, string> = {
  google_off: "El acceso con Google no está disponible ahora mismo.",
  google_cancel: "Has cancelado el acceso con Google.",
  google_state: "La sesión de Google ha caducado. Vuelve a intentarlo.",
  google_fail: "No se pudo completar el acceso con Google. Inténtalo de nuevo.",
  google_unverified: "Tu cuenta de Google no tiene el email verificado.",
  google_taken: "Esa cuenta ya está vinculada a otra cuenta de Google.",
  rate: "Demasiados intentos. Espera unos minutos.",
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; redirectedFrom?: string }> }) {
  const sp = await searchParams
  const r = sp.redirectedFrom
  const next = r && r.startsWith("/") && !r.startsWith("//") ? r : "/"
  if (await getUser()) redirect(next)
  return (
    <AuthForm
      googleEnabled={googleEnabled()}
      initialError={sp.error ? ERRORS[sp.error] ?? "Algo ha fallado." : null}
      next={next}
    />
  )
}
