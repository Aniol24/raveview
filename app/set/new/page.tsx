import { redirect } from "next/navigation"
import { Navbar } from "@/components/navbar"
import { getMe } from "@/lib/actions"
import { NewSetForm } from "./form"

export const dynamic = "force-dynamic"
export const metadata = { title: "Añadir set" }

export default async function NewSetPage() {
  const me = await getMe()
  if (!me) redirect("/login?redirectedFrom=/set/new")
  if (!me.is_admin) redirect("/")

  return (
    <div className="min-h-[100dvh]">
      <Navbar />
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
