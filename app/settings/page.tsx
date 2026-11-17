import { redirect } from "next/navigation"
import { Navbar } from "@/components/navbar"
import { getUser } from "@/lib/auth"
import { getAccount } from "@/lib/account-actions"
import { GoogleRow, PasskeysSection, PasswordSection, ProfileSection, SessionsSection, Notice } from "./sections"

export const dynamic = "force-dynamic"
export const metadata = { title: "Ajustes" }

const MESSAGES: Record<string, [kind: "ok" | "error", text: string]> = {
  google_linked: ["ok", "Google vinculado. Ya puedes entrar con tu cuenta de Google."],
  google_taken: ["error", "Esa cuenta de Google ya está vinculada a otro usuario de Raveview."],
  google_email_taken: ["error", "El email de esa cuenta de Google pertenece a otro usuario de Raveview."],
  google_cancel: ["error", "Has cancelado la vinculación con Google."],
  google_fail: ["error", "No se pudo vincular Google. Inténtalo de nuevo."],
  google_unverified: ["error", "Tu cuenta de Google no tiene el email verificado."],
}

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  if (!(await getUser())) redirect("/login?redirectedFrom=/settings")
  const [account, sp] = await Promise.all([getAccount(), searchParams])
  const msg = MESSAGES[sp.ok ?? sp.error ?? ""]

  return (
    <div className="min-h-[100dvh]">
      <Navbar />
      <main className="container-rv max-w-3xl pb-24 pt-8 md:pt-12">
        <p className="eyebrow">Cuenta</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] md:text-3xl">Ajustes</h1>
        <p className="mt-2 font-mono text-sm text-muted-foreground">{account.email}</p>

        {msg ? <Notice kind={msg[0]} className="mt-6">{msg[1]}</Notice> : null}

        <div className="mt-10 space-y-12">
          <ProfileSection username={account.profile.username} displayName={account.profile.displayName ?? ""} />

          <section aria-labelledby="access-title">
            <SectionTitle id="access-title" title="Cómo entras" desc="Puedes tener varios métodos a la vez. Siempre debe quedar al menos uno." />
            <div className="mt-5 divide-y divide-border rounded-2xl border border-border bg-card">
              <GoogleRow enabled={account.googleEnabled} linkedEmail={account.google ? account.google.email ?? "" : null} />
              <PasskeysSection passkeys={account.passkeys} />
              <PasswordSection hasPassword={account.hasPassword} />
            </div>
          </section>

          <SessionsSection sessions={account.sessions} />
        </div>
      </main>
    </div>
  )
}

function SectionTitle({ id, title, desc }: { id: string; title: string; desc?: string }) {
  return (
    <div>
      <h2 id={id} className="text-lg font-semibold tracking-[-0.02em]">{title}</h2>
      {desc ? <p className="mt-1 text-sm text-muted-foreground">{desc}</p> : null}
    </div>
  )
}
