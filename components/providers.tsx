"use client"

import { MotionConfig } from "framer-motion"
import { Toaster } from "sonner"

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 420, damping: 36, mass: 0.8 }}>
      {children}
      <Toaster
        theme="dark"
        position="bottom-center"
        offset={88}
        mobileOffset={88}
        toastOptions={{
          classNames: {
            toast:
              "!rounded-xl !border !border-white/10 !bg-[#16161a]/95 !text-foreground !shadow-2xl !shadow-black/50 backdrop-blur-xl !font-sans",
            description: "!text-muted-foreground",
            success: "[&_[data-icon]]:!text-primary",
            error: "[&_[data-icon]]:!text-destructive",
          },
        }}
      />
    </MotionConfig>
  )
}
