"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Check, Loader2, MapPin } from "lucide-react"
import { toast } from "sonner"
import { upsertReview } from "@/lib/actions"
import { cn } from "@/lib/utils"

const LABELS = ["", "Horrible", "Muy malo", "Malo", "Flojo", "Correcto", "Bien", "Muy bien", "Notable", "Excelente", "Obra maestra"]

type Value = { rating: number; comment: string; wasPresent: boolean }

export function ReviewComposer({ setId, initial }: { setId: string; initial: Value | null }) {
  const router = useRouter()
  const [rating, setRating] = useState(initial?.rating ?? 0)
  const [hover, setHover] = useState(0)
  const [comment, setComment] = useState(initial?.comment ?? "")
  const [wasPresent, setWasPresent] = useState(initial?.wasPresent ?? false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [pending, start] = useTransition()

  const shown = hover || rating
  const dirty =
    !initial || initial.rating !== rating || initial.comment !== comment.trim() || initial.wasPresent !== wasPresent

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (rating < 1) return setError("Elige una nota del 1 al 10.")
    setError(null)
    start(async () => {
      const res = await upsertReview(setId, { rating, comment: comment.trim(), wasPresent })
      if (res.error) return setError(res.error)
      toast.success(initial ? "Cambios guardados" : "Reseña publicada", {
        description: `Tu nota: ${rating}/10`,
      })
      setSaved(true)
      router.refresh()
      setTimeout(() => setSaved(false), 2500)
    })
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault()
      setRating((r) => Math.min(10, r + 1))
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault()
      setRating((r) => Math.max(1, r - 1))
    }
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Tu nota</p>
          <p className="mt-1 h-5 text-sm text-foreground/80">{LABELS[shown]}</p>
        </div>
        <p className="font-mono tabular leading-none">
          <span className={cn("text-4xl font-medium tracking-[-0.04em]", shown ? "text-foreground" : "text-ash")}>
            {shown || "–"}
          </span>
          <span className="text-sm text-muted-foreground">/10</span>
        </p>
      </div>

      <div
        role="radiogroup"
        aria-label="Nota del 1 al 10"
        className="mt-4 grid grid-cols-10 gap-1"
        onMouseLeave={() => setHover(0)}
        onKeyDown={onKey}
      >
        {Array.from({ length: 10 }, (_, i) => i + 1).map((v) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={rating === v}
            aria-label={`Puntuación ${v}`}
            tabIndex={rating === v || (rating === 0 && v === 1) ? 0 : -1}
            onClick={() => setRating(v)}
            onMouseEnter={() => setHover(v)}
            className="group flex h-11 flex-col items-center justify-end gap-1.5 outline-none"
          >
            <span
              className={cn(
                "h-2.5 w-full origin-bottom rounded-full transition-[background-color,transform] duration-200 group-active:scale-y-150",
                v <= shown ? "bg-primary" : "bg-white/[0.09] group-hover:bg-white/20",
                "group-focus-visible:ring-2 group-focus-visible:ring-ring"
              )}
            />
            <span className={cn("font-mono text-[10px] tabular", v === shown ? "text-foreground" : "text-ash")}>{v}</span>
          </button>
        ))}
      </div>

      <label className="mt-5 block">
        <span className="text-sm text-muted-foreground">Comentario <span className="text-ash">(opcional)</span></span>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={4}
          maxLength={5000}
          placeholder="Qué funcionó, qué no, el momento que te voló la cabeza…"
          className="mt-2 w-full resize-y rounded-xl border border-input bg-background px-3.5 py-3 text-[15px] leading-relaxed outline-none transition placeholder:text-ash focus:border-white/25 focus:ring-2 focus:ring-ring"
        />
      </label>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          role="switch"
          aria-checked={wasPresent}
          onClick={() => setWasPresent((v) => !v)}
          className={cn(
            "inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-sm transition-colors",
            wasPresent
              ? "border-primary/30 bg-primary/10 text-primary"
              : "border-input text-muted-foreground hover:text-foreground"
          )}
        >
          <MapPin className="h-4 w-4" />
          Estuve allí
        </button>

        <button
          type="submit"
          disabled={pending || rating < 1 || !dirty}
          className="press inline-flex h-10 min-w-[140px] items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {pending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : saved ? (
            <>
              <Check className="h-4 w-4" /> Guardada
            </>
          ) : initial ? (
            "Guardar cambios"
          ) : (
            "Publicar reseña"
          )}
        </button>
      </div>
      {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
    </form>
  )
}
