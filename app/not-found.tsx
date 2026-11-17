import Link from "next/link"
import { Navbar } from "@/components/navbar"
import { LogoMark } from "@/components/logo"

export default function NotFound() {
  return (
    <div className="min-h-[100dvh]">
      <Navbar />
      <main className="container-rv flex flex-col items-start py-24 md:py-32">
        <LogoMark className="h-10 w-10 text-ash" />
        <p className="eyebrow mt-8">Error 404</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">Aquí no suena nada.</h1>
        <p className="mt-2 text-muted-foreground">La página que buscas no existe o se ha movido.</p>
        <div className="mt-8 flex gap-2">
          <Link href="/" className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">
            Volver al inicio
          </Link>
          <Link href="/discovery" className="inline-flex h-10 items-center rounded-lg border border-input bg-card px-4 text-sm">
            Descubrir sets
          </Link>
        </div>
      </main>
    </div>
  )
}
