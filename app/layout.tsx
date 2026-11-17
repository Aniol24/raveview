import type React from "react"
import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { ThemeProvider } from "@/components/theme-provider"
import "./globals.css"

const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans" })
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" })

export const metadata: Metadata = {
  title: { default: "Raveview — reseñas de DJ sets", template: "%s · Raveview" },
  description: "Puntúa y comenta DJ sets de YouTube y SoundCloud, y sigue lo que escuchan tus amigos.",
  applicationName: "Raveview",
}

export const viewport: Viewport = {
  themeColor: "#0a0a0b",
  colorScheme: "dark",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`dark ${geist.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <body className="min-h-[100dvh] bg-background pb-[calc(4rem+env(safe-area-inset-bottom))] text-foreground antialiased md:pb-0">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}
