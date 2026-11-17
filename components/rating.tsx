import { Star } from "lucide-react"
import { cn } from "@/lib/utils"

/** Nota canónica: número mono + estrella Acid. */
export function RatingChip({
  value,
  count,
  size = "sm",
  className,
}: {
  value?: number | null
  count?: number
  size?: "xs" | "sm" | "md"
  className?: string
}) {
  const has = typeof value === "number" && value > 0
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-mono tabular leading-none",
        size === "xs" && "text-[11px]",
        size === "sm" && "text-xs",
        size === "md" && "text-sm",
        className
      )}
    >
      <Star
        className={cn(
          size === "md" ? "h-3.5 w-3.5" : "h-3 w-3",
          has ? "fill-primary text-primary" : "text-ash"
        )}
        aria-hidden
      />
      <span className={has ? "text-foreground" : "text-ash"}>{has ? formatScore(value!) : "—"}</span>
      {typeof count === "number" && count > 0 ? <span className="text-muted-foreground">({count})</span> : null}
      <span className="sr-only">sobre 10</span>
    </span>
  )
}

export function formatScore(v: number) {
  return Number.isInteger(v) ? String(v) : v.toFixed(1)
}

/** Barra de 10 segmentos (solo lectura) */
export function ScoreBar({ value, className, animate = true }: { value: number; className?: string; animate?: boolean }) {
  return (
    <div className={cn("flex gap-[3px]", className)} aria-hidden>
      {Array.from({ length: 10 }).map((_, i) => {
        const fill = Math.min(Math.max(value - i, 0), 1)
        return (
          <span key={i} className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.08]">
            <span
              className={cn("absolute inset-y-0 left-0 bg-primary", animate && "rv-grow-x")}
              style={{ width: `${fill * 100}%`, animationDelay: animate ? `${120 + i * 45}ms` : undefined }}
            />
          </span>
        )
      })}
    </div>
  )
}
