"use client"

import type { ReactNode } from "react"

import { GlassSurfaceProvider } from "@/components/liquid-glass/glass-surface"
import { GlassToaster } from "@/components/liquid-glass/glass-toast"

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <GlassSurfaceProvider surface="liquid">
      {children}
      <GlassToaster gather={false} />
    </GlassSurfaceProvider>
  )
}
