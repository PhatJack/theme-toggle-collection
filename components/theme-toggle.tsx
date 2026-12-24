"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { useSyncExternalStore } from "react"
import { flushSync } from "react-dom"

import { GlassButton } from "@/components/liquid-glass"
import { themeVariants, type ThemeVariant } from "@/data/varitants"

type Theme = "light" | "dark"

const subscribeToHydration = () => () => {}
let latestMotion = 0

function animateTheme(
  variant: ThemeVariant,
  control: HTMLElement,
  theme: Theme,
  change: () => void,
  quick: boolean
) {
  const motion = themeVariants[variant]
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
    void import("@/data/resource/glass-sweep")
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

  void Promise.all([
    import("@/lib/three-theme-motion"),
    import(`../data/resource/${variant}.tsx`),
  ])
    .then(([{ playThemeMotion }, { fragmentShader, commitAt }]) => {
      if (motionId === latestMotion) {
        playThemeMotion(motion, fragmentShader, commitAt, point, theme === "dark", apply, quick)
      }
    })
    .catch(apply)
}

export function ThemeToggle({ variant, quick = false }: { variant: ThemeVariant; quick?: boolean }) {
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
        className="pointer-events-none absolute -inset-x-8.25 -inset-y-7.75"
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
        onClick={(event) => animateTheme(variant, event.currentTarget, nextTheme, () => setTheme(nextTheme), quick)}
      />
    </div>
  )
}
