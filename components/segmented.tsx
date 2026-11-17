"use client"

import { useId } from "react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
  size = "sm",
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
  label: string
  className?: string
  size?: "sm" | "md"
}) {
  const id = useId()
  const onKey = (e: React.KeyboardEvent) => {
    const i = options.findIndex((o) => o.value === value)
    if (e.key === "ArrowRight") onChange(options[(i + 1) % options.length].value)
    else if (e.key === "ArrowLeft") onChange(options[(i - 1 + options.length) % options.length].value)
    else return
    e.preventDefault()
  }
  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKey}
      className={cn("inline-flex rounded-lg border border-border bg-card p-0.5", size === "md" && "w-full rounded-xl p-1", className)}
    >
      {options.map((o) => {
        const active = value === o.value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative isolate rounded-md px-3 transition-colors duration-200",
              size === "sm" ? "h-8 text-[13px]" : "h-10 flex-1 rounded-lg text-sm font-medium",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {active ? (
              <motion.span
                layoutId={`seg-${id}`}
                className={cn("absolute inset-0 -z-10 bg-white/[0.08]", size === "sm" ? "rounded-md" : "rounded-lg shadow-sm shadow-black/40")}
                transition={{ type: "spring", stiffness: 500, damping: 40 }}
              />
            ) : null}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
