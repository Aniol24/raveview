import Link from "next/link"
import { redirect } from "next/navigation"
import { getMe } from "@/lib/actions"
import { NewSetForm } from "./form"

export const dynamic = "force-dynamic"
export const metadata = { title: "Añadir set" }

export default async function NewSetPage() {
  const me = await getMe()
  if (!me) redirect("/login?redirectedFrom=/set/new")
  if (!me.is_admin) {
    return (
      <main className="container-rv flex max-w-3xl flex-col items-start py-24">
        <p className="eyebrow">Acceso restringido</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">Solo los administradores pueden añadir sets.</h1>
        <p className="mt-2 text-muted-foreground">Si echas en falta un set, pídeselo a un administrador.</p>
        <Link href="/discovery" className="press mt-8 inline-flex h-10 items-center rounded-lg border border-input bg-card px-4 text-sm hover:bg-muted">
          Volver a Descubrir
        </Link>
      </main>
    )
  }

  return (
    <div className="min-h-[100dvh]">
      <main className="container-rv max-w-3xl pb-20 pt-8 md:pt-12">
        <p className="eyebrow">Catálogo</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] md:text-3xl">Añadir un set</h1>
        <p className="mt-2 max-w-[55ch] text-sm text-muted-foreground">
          Pega el enlace de YouTube o SoundCloud. Sacamos el título, el artista, la duración y la carátula
          automáticamente; si el set ya existe, te llevamos a él.
        </p>
        <NewSetForm />
      </main>
    </div>
  )
}
