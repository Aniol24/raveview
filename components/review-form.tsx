"use client"

import type React from "react"
import { useEffect, useMemo, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { Star, MapPin } from "lucide-react"

interface ReviewFormProps {
  onSubmit: (review: {
    rating: number
    comment: string
    wasPresent: boolean
  }) => void
  onCancel?: () => void
}

export function ReviewForm({ onSubmit, onCancel }: ReviewFormProps) {
  const [rating, setRating] = useState(0)
  const [hoveredRating, setHoveredRating] = useState(0)
  const [comment, setComment] = useState("")
  const [wasPresent, setWasPresent] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Mobile: tap/drag rating
  const starsRef = useRef<HTMLDivElement | null>(null)

  const activeRating = hoveredRating || rating

  const setRatingFromClientX = (clientX: number) => {
    const el = starsRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const x = Math.min(Math.max(clientX - rect.left, 0), rect.width)
    const value = Math.round((x / rect.width) * 10)
    setRating(Math.min(10, Math.max(1, value)))
  }

  useEffect(() => {
    const el = starsRef.current
    if (!el) return

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return
      e.preventDefault()
      ;(e.target as HTMLElement)?.setPointerCapture?.(e.pointerId)
      setRatingFromClientX(e.clientX)
    }
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return
      if (e.buttons === 0) return
      setRatingFromClientX(e.clientX)
    }

    el.addEventListener("pointerdown", onPointerDown, { passive: false })
    el.addEventListener("pointermove", onPointerMove, { passive: true })

    return () => {
      el.removeEventListener("pointerdown", onPointerDown)
      el.removeEventListener("pointermove", onPointerMove)
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!comment.trim() || rating < 1) return
    setSubmitting(true)
    try {
      onSubmit({ rating, comment: comment.trim(), wasPresent })
      setRating(0)
      setHoveredRating(0)
      setComment("")
      setWasPresent(false)
    } finally {
      setSubmitting(false)
    }
  }

  const ratingLabel = useMemo(() => {
    if (activeRating <= 0) return "Sin puntuación"
    return `${activeRating}/10`
  }, [activeRating])

  return (
    <Card className="border-primary/20">
      <CardHeader className="py-4">
        <CardTitle className="text-base sm:text-lg">Escribir Reseña</CardTitle>
      </CardHeader>

      <CardContent className="px-3 pb-4 sm:px-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* COMMENT */}
          <div className="space-y-2">
            <Textarea
              id="comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="¿Qué te pareció el set?"
              rows={4}
              required
              className="text-sm sm:text-base"
            />
          </div>

          {/* RATING + PRESENT */}
          <div className="space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center justify-between gap-3">
                <div
                  ref={starsRef}
                  className="flex flex-wrap items-center gap-1 pr-2"
                  aria-label="Seleccionar puntuación"
                >
                  {Array.from({ length: 10 }).map((_, i) => {
                    const value = i + 1
                    const isActive = value <= activeRating
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setRating(value)}
                        onMouseEnter={() => setHoveredRating(value)}
                        onMouseLeave={() => setHoveredRating(0)}
                        className="p-1"
                        aria-label={`Puntuación ${value}`}
                      >
                        <Star
                          className={cn(
                            "h-6 w-6 sm:h-7 sm:w-7 transition-colors",
                            isActive
                              ? "fill-emerald-500 text-emerald-500"
                              : "text-neutral-600 hover:text-emerald-400"
                          )}
                        />
                      </button>
                    )
                  })}
                </div>

                
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={wasPresent}
                onClick={() => setWasPresent((v) => !v)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    setWasPresent((v) => !v)
                  }
                }}
                className={cn(
                  "inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full px-3 py-2 text-sm transition",
                  "border",
                  wasPresent
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.25)]"
                    : "border-neutral-700 bg-neutral-900 text-neutral-300 hover:border-neutral-600"
                )}
              >
                <MapPin className={cn("h-4 w-4", wasPresent ? "text-emerald-400" : "text-neutral-400")} />
                <span className="font-medium">
                  {wasPresent ? "Yo estuve allí" : "No estuve allí"}
                </span>
              </button>
            </div>
          </div>

          {/* ACTIONS */}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:gap-3">
            {onCancel && (
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                className="w-full sm:w-auto"
              >
                Cancelar
              </Button>
            )}

            <Button
              type="submit"
              className="w-full sm:flex-1"
              disabled={submitting || rating < 1 || !comment.trim()}
            >
              {submitting ? "Enviando..." : "Publicar reseña"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}