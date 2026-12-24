"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import type { MouseEvent } from "react"
import { flushSync } from "react-dom"
import { GlassButton } from "@/components/liquid-glass/glass-button"

import { sweepFrom, sweepPage, type SweepOptions } from "@/components/liquid-glass/glass-sweep"

// Timing and palettes from the Liquid Glass docs theme switch (MIT).
// https://github.com/bilalgursen/liquid-glass/blob/main/src/site/theme.ts
const tune = {
  look: "band",
  gather: 620,
  hold: 1,
  strike: 1,
  snap: 440,
  release: 220,
  run: 2700,
  tight: 28,
  curve: 0.12,
  alpha: 1.1,
  brightness: 1.15,
  dim: 1.15,
  swell: 0.15,
  tones: 0,
  soft: 1.2,
  dusk: 0.09,
} satisfies SweepOptions["tune"]

const palettes = {
  dark: { a: [0.6845, 0.4668, 0.5485], b: [0.3523, 0.3275, 0.4449], c: [0.5, 0.5, 0.5], d: [0.8777, 0.2144, 0.525] },
  light: { a: [0.2145, 0.5587, 0.8347], b: [0.258, 0.2285, 0.173], c: [0.5, 0.5, 0.5], d: [0.3511, 0.9302, 0.6401] },
}

export function playGlassThemeSweep(control: Element, theme: keyof typeof palettes, change: () => void) {
  const { at, keep, above } = sweepFrom(control, "center")
  const played = sweepPage({
    at,
    keep,
    above,
    from: "top",
    colors: null,
    tune: { ...tune, palette: palettes[theme] },
    work: Promise.resolve(),
    change,
  })
  if (!played) change()
}

const accent = "#806bf5"

export function ThemeToggle({ gpu = true }: { gpu?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme()

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    const nextTheme = resolvedTheme === "dark" ? "light" : "dark"
    const change = () => flushSync(() => setTheme(nextTheme))
    if (!gpu || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      change()
      return
    }
    try {
      if (document.querySelector("[data-sweep-band]")) return
      playGlassThemeSweep(event.currentTarget, nextTheme, change)
    } catch {
      change()
    }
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
