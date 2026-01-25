import { Navbar } from "@/components/navbar"
import DiscoveryClient from "./ui"

export const dynamic = "force-dynamic"

export default function DiscoveryPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <DiscoveryClient />
    </div>
  )
}