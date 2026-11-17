"use client"

import { useLayoutEffect } from "react"

// Atrás/adelante del navegador debe conservar la posición; cualquier otra navegación empieza arriba.
let lastPop = 0
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    lastPop = Date.now()
  })
}

export function ScrollReset() {
  useLayoutEffect(() => {
    if (Date.now() - lastPop < 1000) return
    if (window.location.hash) return
    window.scrollTo({ top: 0, left: 0, behavior: "instant" })
  }, [])
  return null
}
