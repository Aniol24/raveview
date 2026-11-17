/** Se vuelve a montar en cada navegación: entrada suave del contenido de la página. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="rv-page">{children}</div>
}
