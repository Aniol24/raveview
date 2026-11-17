import { cn } from "@/lib/utils"

/** Marca de Raveview: un ojo cuyo iris es un vinilo. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={cn("h-6 w-6", className)}>
      <path
        d="M2.5 16C6.6 9.4 11 6.5 16 6.5S25.4 9.4 29.5 16C25.4 22.6 21 25.5 16 25.5S6.6 22.6 2.5 16Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="16" r="6.6" fill="var(--primary, #c8eb6a)" />
      <circle cx="16" cy="16" r="4.4" stroke="#0a0a0b" strokeOpacity=".35" strokeWidth=".8" />
      <circle cx="16" cy="16" r="1.6" fill="#0a0a0b" />
    </svg>
  )
}

export function Logo({ className, markClassName }: { className?: string; markClassName?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-foreground", className)}>
      <LogoMark className={markClassName} />
      <span className="text-[17px] font-semibold tracking-[-0.04em] leading-none">raveview</span>
    </span>
  )
}
