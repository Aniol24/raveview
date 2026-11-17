import { Suspense } from "react"
import { Navbar } from "@/components/navbar"
import DiscoveryClient from "./ui"

export const dynamic = "force-dynamic"
export const metadata = { title: "Descubrir" }

export default function DiscoveryPage() {
  return (
    <div className="min-h-[100dvh]">
      <Navbar />
      <Suspense>
        <DiscoveryClient />
      </Suspense>
    </div>
  )
}
