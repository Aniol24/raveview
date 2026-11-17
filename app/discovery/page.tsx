import { Suspense } from "react"
import DiscoveryClient from "./ui"

export const dynamic = "force-dynamic"
export const metadata = { title: "Descubrir" }

export default function DiscoveryPage() {
  return (
    <div className="min-h-[100dvh]">
      <Suspense>
        <DiscoveryClient />
      </Suspense>
    </div>
  )
}
