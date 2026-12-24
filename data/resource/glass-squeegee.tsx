"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import type { MouseEvent } from "react"
import { flushSync } from "react-dom"

import { GlassButton } from "@/components/liquid-glass/glass-button"
import { sweepFrom, sweepPage } from "@/components/liquid-glass/glass-sweep"

const accent = "#42b9d8"

export function playGlassSqueegee(control: HTMLElement, change: () => void, quick = false) {
  if (document.querySelector("[data-sweep-band], [data-theme-view-transition]")) return

  const played = sweepPage({
    ...sweepFrom(control, "top"),
    colors: ["#25406d", "#48b6cb", "#b6eff3", "#efffff"],
    tune: {
      look: "wave",
      gather: 0,
      wave: {
        anticipation: 0.12,
        travel: quick ? 1.18 : 1.55,
        rimFade: quick ? 0.9 : 1.15,
        linger: 0,
        hairlineLinger: 0.24,
        hairlineFade: 0.45,
        pull: 6,
        inhale: 0,
        gatherGlow: 0,
        gatherDots: 0,
        amplitude: 26,
        lensWidth: 78,
        blur: 8,
        blurAhead: 28,
        blurBehind: 42,
        lead: 45,
        tail: 66,
        hairlineWidth: 2,
        particleCount: 0,
        particleLife: 0,
      },
    },
    work: Promise.resolve(),
    change,
  })
  if (!played) change()
}

export function ThemeToggle({ quick = false, gpu = true }: { quick?: boolean; gpu?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme()

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    const nextTheme = resolvedTheme === "dark" ? "light" : "dark"
    const change = () => flushSync(() => setTheme(nextTheme))
    if (!gpu) {
      change()
      return
    }
    playGlassSqueegee(event.currentTarget, change, quick)
  }

  return (
    <GlassButton
      aria-label="Toggle theme"
      material="tinted"
      size="lg"
      className="w-12 px-0!"
      style={{
        border: `1px solid color-mix(in srgb, ${accent} 55%, Canvas)`,
        backgroundColor: `color-mix(in srgb, ${accent} 22%, Canvas)`,
        color: "CanvasText",
      }}
      icon={<><Moon className="dark:hidden" /><Sun className="hidden dark:block" /></>}
      onClick={handleClick}
    />
  )
}
