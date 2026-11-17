import { ScrollReset } from "@/components/scroll-reset"

/** Se vuelve a montar en cada navegación: empieza arriba del todo y entra con un fundido suave. */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <div className="rv-page">
      <ScrollReset />
      {children}
    </div>
  )
}
