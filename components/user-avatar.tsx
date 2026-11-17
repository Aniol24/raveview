import { cn } from "@/lib/utils"

export function initials(name?: string | null) {
  return (name || "?")
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

/** Avatar con iniciales de respaldo. Sin colores chillones: tonos neutros según el nombre. */
export function UserAvatar({
  name,
  src,
  className,
}: {
  name?: string | null
  src?: string | null
  className?: string
}) {
  const tones = ["#26262b", "#2b2a24", "#24292a", "#2a2428", "#25282a"]
  const tone = tones[[...(name || "")].reduce((a, c) => a + c.charCodeAt(0), 0) % tones.length]
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 text-xs items-center justify-center overflow-hidden rounded-full ring-1 ring-white/10",
        className
      )}
      style={{ background: tone }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="font-medium tracking-wide text-white/80">
          {initials(name)}
        </span>
      )}
    </span>
  )
}
