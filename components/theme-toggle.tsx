"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { useSyncExternalStore } from "react"
import { flushSync } from "react-dom"

import { areGpuEffectsEnabled } from "@/components/gpu-effects-switch"
import { GlassButton } from "@/components/liquid-glass"
import { playBlackHole } from "@/data/resource/black-hole"
import { playDomino } from "@/data/resource/domino"
import { playFlameOn } from "@/data/resource/flame-on"
import { playGlassShutter } from "@/data/resource/glass-shutter"
import { playLiquidFlood } from "@/data/resource/liquid-flood"
import type { LiquidDragPosition } from "@/data/resource/liquid-drag"
import { playStageCurtain } from "@/data/resource/stage-curtain"
import { playVenom } from "@/data/resource/venom"
import { themeVariants, type ThemeVariant } from "@/data/varitants"

type Theme = "light" | "dark"

const subscribeToHydration = () => () => {}
let latestMotion = 0
const viewTransitions = {
  "black-hole": playBlackHole,
  domino: (change: () => void, quick: boolean) =>
    playDomino(change, quick, "header, #intro :is(h1, p, a, button), #transitions > ul > li, footer nav > div"),
  "flame-on": playFlameOn,
  "glass-shutter": playGlassShutter,
  "stage-curtain": playStageCurtain,
}

function animateTheme(
  variant: ThemeVariant,
  control: HTMLElement,
  theme: Theme,
  change: () => void,
  quick: boolean,
  gpu: boolean,
  position?: LiquidDragPosition,
) {
  const motion = themeVariants[variant]
  if (document.querySelector("[data-sweep-band], [data-theme-view-transition]")) return
  if (("sweep" in motion || "viewTransition" in motion || "refraction" in motion) && document.querySelector("canvas[data-theme-motion]")) return

  const motionId = ++latestMotion
  if (matchMedia("(prefers-reduced-motion: reduce)").matches ||
    (!("viewTransition" in motion) && (!gpu || !areGpuEffectsEnabled()))) {
    change()
    return
  }

  const apply = () => {
    if (motionId === latestMotion) flushSync(change)
  }

  if ("viewTransition" in motion) {
    if (motion.viewTransition === "liquid-flood") void playLiquidFlood(control, apply, quick)
    else if (motion.viewTransition === "venom") void playVenom(control, theme === "dark", apply, quick, gpu && areGpuEffectsEnabled())
    else void viewTransitions[motion.viewTransition](apply, quick)
    return
  }

  const playWebGL = (play: () => void) => {
    if (motionId !== latestMotion) return
    if (areGpuEffectsEnabled()) play()
    else apply()
  }

  if ("sweep" in motion) {
    const play = motion.sweep === "glass-squeegee"
      ? import("@/data/resource/glass-squeegee").then(({ playGlassSqueegee }) => {
        playWebGL(() => playGlassSqueegee(control, apply, quick))
      })
      : import("@/data/resource/glass-sweep").then(({ playGlassThemeSweep }) => {
        playWebGL(() => playGlassThemeSweep(control, theme, apply))
      })
    void play.catch(apply)
    return
  }

  if ("refraction" in motion) {
    void import("@/data/resource/liquid-drag")
      .then(({ playLiquidDrag }) => playWebGL(() => void playLiquidDrag(control, theme, apply, quick, position)))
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
      playWebGL(() => playThemeMotion(motion, fragmentShader, commitAt, point, theme === "dark", apply, quick))
    })
    .catch(apply)
}

export function ThemeToggle({
  variant,
  quick = false,
  gpu = true,
  position,
}: {
  quick?: boolean
  gpu?: boolean
} & (
  | { variant: "liquid-drag"; position?: LiquidDragPosition }
  | { variant: Exclude<ThemeVariant, "liquid-drag">; position?: never }
)) {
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
        onClick={(event) => animateTheme(variant, event.currentTarget, nextTheme, () => setTheme(nextTheme), quick, gpu, position)}
      />
    </div>
  )
}
