import { FeedMasonrySkeleton } from "@/components/feed-masonry"

export default function Loading() {
  return (
    <div className="min-h-[100dvh]">
      <div className="h-14 border-b border-border md:h-16" />
      <main className="container-rv pt-10">
        <div className="rv-skeleton h-4 w-32 rounded" />
        <div className="rv-skeleton mt-4 h-10 w-2/3 max-w-xl rounded-lg" />
        <div className="mt-10">
          <FeedMasonrySkeleton count={10} />
        </div>
      </main>
    </div>
  )
}
