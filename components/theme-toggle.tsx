"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { useSyncExternalStore } from "react"
import { flushSync } from "react-dom"

import { GlassButton } from "@/components/liquid-glass"
import type { ThemeMotion } from "@/lib/three-theme-motion"

export const themeVariants = {
  "glass-sweep": { name: "Glass Sweep", note: "Top-down color band", accent: "#806bf5", sweep: true },
  "prism-fold": { name: "Prism Fold", note: "Prismatic panels", effect: 0, accent: "#a478ff" },
  "gravity-well": { name: "Gravity Well", note: "Spiral distortion", effect: 1, accent: "#677afa" },
  "aurora-curtain": { name: "Aurora Curtain", note: "Light ribbons", effect: 2, accent: "#4acdad" },
  "diamond-grid": { name: "Diamond Grid", note: "Reflective facets", effect: 3, accent: "#c37cff" },
  "ink-bloom": { name: "Ink Bloom", note: "Turbulent ink", effect: 4, accent: "#e766a7" },
  "orbit-rings": { name: "Orbit Rings", note: "Interference waves", effect: 5, accent: "#50bde8" },
  "pixel-drift": { name: "Pixel Drift", note: "Voxel tiles", effect: 6, accent: "#e99a55" },
  kaleidoscope: { name: "Kaleidoscope", note: "Mirrored spectrum", effect: 7, accent: "#e57be2" },
} as const satisfies Record<string, { name: string; note: string; accent: string } & (ThemeMotion | { sweep: true })>

export type ThemeVariant = keyof typeof themeVariants
type Theme = "light" | "dark"

const subscribeToHydration = () => () => {}
let latestMotion = 0

function animateTheme(
  motion: (typeof themeVariants)[ThemeVariant],
  control: HTMLElement,
  theme: Theme,
  change: () => void
) {
  if (document.querySelector("[data-sweep-band]")) return
  if ("sweep" in motion && document.querySelector("canvas[data-theme-motion]")) return

  const motionId = ++latestMotion
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    change()
    return
  }

  const apply = () => {
    if (motionId === latestMotion) flushSync(change)
  }

  if ("sweep" in motion) {
    void import("@/lib/glass-theme-sweep")
      .then(({ playGlassThemeSweep }) => {
        if (motionId === latestMotion) playGlassThemeSweep(control, theme, apply)
      })
      .catch(apply)
    return
  }

  const bounds = control.getBoundingClientRect()
  const point = {
    x: (bounds.left + bounds.width / 2) / innerWidth,
    y: 1 - (bounds.top + bounds.height / 2) / innerHeight,
  }

  void import("@/lib/three-theme-motion")
    .then(({ playThemeMotion }) => {
      if (motionId === latestMotion) {
        playThemeMotion(motion, point, theme === "dark", apply)
      }
    })
    .catch(apply)
}

export function ThemeToggle({ variant }: { variant: ThemeVariant }) {
  const { resolvedTheme, setTheme } = useTheme()
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false
  )
  const theme = hydrated && resolvedTheme === "dark" ? "dark" : "light"
  const motion = themeVariants[variant]
  const { name, accent } = motion
  const nextTheme = theme === "dark" ? "light" : "dark"
  const ModeIcon = theme === "dark" ? Sun : Moon
  const label = `${name} · Switch to ${nextTheme} mode`

  return (
    <div className="relative grid w-fit place-items-center">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-[33px] -inset-y-[31px]"
        style={{ background: `radial-gradient(ellipse, color-mix(in srgb, ${accent} 27%, transparent), transparent 67%)` }}
      />
      <GlassButton
        aria-label={label}
        size="lg"
        material="tinted"
        className="w-12 px-0!"
        style={{
          border: `1px solid color-mix(in srgb, ${accent} 55%, Canvas)`,
          backgroundColor: `color-mix(in srgb, ${accent} 22%, Canvas)`,
          color: "CanvasText",
        }}
        icon={<ModeIcon aria-hidden="true" />}
        onClick={(event) => animateTheme(motion, event.currentTarget, nextTheme, () => setTheme(nextTheme))}
      />
    </div>
  )
}
