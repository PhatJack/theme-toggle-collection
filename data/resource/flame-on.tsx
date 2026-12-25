"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { flushSync } from "react-dom"

import { GlassButton } from "@/components/liquid-glass/glass-button"

const accent = "#fb762e"
const clipProperty = "--flame-on-clip"
const layers = [
  { height: 1, shift: 0, colors: ["#ff330000", "#e029079e", "#ff4e08e8"] },
  { height: 0.68, shift: 1.9, colors: ["#ff600000", "#ff7a0be0", "#ffb128"] },
  { height: 0.36, shift: 3.7, colors: ["#ffbb3100", "#ffd35ed9", "#fff1bd"] },
]

const wave = (x: number, time: number) => Math.sin(x * 0.026 + time * 6) * 6 + Math.sin(x * 0.071 - time * 9) * 3

function drawFire(ctx: CanvasRenderingContext2D, width: number, height: number, front: number, size: number, time: number) {
  ctx.clearRect(0, 0, width, height)

  // The charred edge follows the same contour as the old page's clip.
  const steps = Math.min(420, Math.ceil(width / 5))
  const edge = Array.from({ length: steps + 1 }, (_, i) => front + wave(i * width / steps, time))
  const strip = (topAt: (x: number, y: number) => number, depth: number) => {
    ctx.beginPath()
    edge.forEach((y, i) => ctx.lineTo(i * width / steps, topAt(i * width / steps, y)))
    for (let i = steps; i >= 0; i--) ctx.lineTo(i * width / steps, edge[i] + depth)
    ctx.closePath()
    ctx.fill()
  }

  const soot = ctx.createLinearGradient(0, front - 32, 0, front + 13)
  soot.addColorStop(0, "#33150900")
  soot.addColorStop(0.76, "#321107b8")
  soot.addColorStop(1, "#6a220000")
  ctx.fillStyle = soot
  strip((_, y) => y - 28, 12)

  for (const layer of layers) {
    const reach = size * layer.height
    const heat = ctx.createLinearGradient(0, front - reach, 0, front + 16)
    layer.colors.forEach((color, i) => heat.addColorStop(i / 2, color))
    ctx.fillStyle = heat
    strip((x, y) => {
      const flicker = x * 0.13 + Math.sin(x * 0.042 - time * 7 + layer.shift) * 1.3 + layer.shift
      const tongue = Math.max(0, Math.sin(flicker - time * 5)) ** 3
      const turbulence = 0.66 + 0.34 * Math.sin(x * 0.017 + time * 11 + layer.shift)
      return y - reach * (0.14 + 0.86 * tongue) * turbulence
    }, 8 + layer.height * 6)
  }

  // ponytail: Derive drifting embers from time and index. Add a particle simulation if embers need to interact.
  ctx.fillStyle = "#ffc171"
  for (let i = 0; i < Math.ceil(width / 18); i++) {
    const phase = (time * (0.55 + (i % 7) * 0.046) + i * 0.618) % 1
    const x = (i * 179.31) % width + Math.sin(phase * 6 + i) * 13
    const y = front + wave(x, time) - phase * size * (0.8 + (i % 5) * 0.25)
    ctx.globalAlpha = Math.sin(phase * Math.PI) * (1 - phase)
    ctx.fillRect(x, y, 1.3 + (i % 3) * 0.65, 2.4 + (i % 4) * 0.6)
  }
  ctx.globalAlpha = 1

  const outline = edge.map((y, i) => `${(100 * i / steps).toFixed(3)}% ${y.toFixed(2)}px`)
  return `polygon(0 0, 100% 0, ${outline.reverse().join(", ")})`
}

export async function playFlameOn(change: () => void, quick = false) {
  const root = document.documentElement
  if (root.hasAttribute("data-theme-view-transition") || document.querySelector("[data-sweep-band], canvas[data-theme-motion]")) return
  if (typeof document.startViewTransition !== "function" || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    change()
    return
  }

  const canvas = document.createElement("canvas")
  const ctx = canvas.getContext("2d")
  if (!ctx) {
    change()
    return
  }
  const width = root.clientWidth
  const height = root.clientHeight
  const ratio = Math.min(devicePixelRatio, 1.5, Math.sqrt(2_100_000 / (width * height)))
  const size = Math.min(135, height * 0.18)
  canvas.width = Math.max(1, Math.round(width * ratio))
  canvas.height = Math.max(1, Math.round(height * ratio))
  ctx.scale(canvas.width / width, canvas.height / height)
  canvas.dataset.themeMotion = "flame-on"
  canvas.setAttribute("aria-hidden", "true")
  canvas.style.cssText = `position:fixed;inset:0;width:${width}px;height:${height}px;pointer-events:none;view-transition-name:flame-on-fire`

  const style = document.createElement("style")
  const scope = 'html[data-theme-view-transition="flame-on"]'
  style.textContent = `
    @keyframes flame-on-hold { from { opacity: 1; } to { opacity: 1; } }
    ${scope}::view-transition-group(root), ${scope}::view-transition-old(root),
    ${scope}::view-transition-new(root), ${scope}::view-transition-new(flame-on-fire) {
      animation: none; mix-blend-mode: normal;
    }
    ${scope}::view-transition-old(root) { z-index: 1; clip-path: var(${clipProperty}, none); }
    ${scope}::view-transition-group(flame-on-fire) { animation: flame-on-hold 3s linear both; z-index: 2; }
    ${scope}::view-transition { pointer-events: none; }
  `

  let transition: ViewTransition | undefined
  let frame = 0
  const events = new AbortController()
  try {
    root.dataset.themeViewTransition = "flame-on"
    document.head.append(style)
    transition = document.startViewTransition(() => {
      change()
      document.body.append(canvas)
    })
    await transition.ready

    const duration = quick ? 930 : 1300
    await new Promise<void>((resolve, reject) => {
      for (const event of ["scroll", "resize", "pagehide"]) {
        window.addEventListener(event, () => resolve(), { signal: events.signal })
      }
      void transition?.finished.then(resolve, reject)
      let start: number | undefined
      const draw = (now: number) => {
        start ??= now
        const elapsed = now - start
        const progress = Math.min(1, elapsed / duration)
        const front = height + size * 1.7 - (height + size * 1.7 + 36) * progress
        try {
          root.style.setProperty(clipProperty, drawFire(ctx, width, height, front, size, elapsed / 1000))
          if (progress < 1) frame = requestAnimationFrame(draw)
          else resolve()
        } catch (error) {
          reject(error)
        }
      }
      draw(performance.now())
    })
  } catch {
    if (!transition) change()
  } finally {
    events.abort()
    cancelAnimationFrame(frame)
    transition?.skipTransition()
    await transition?.finished.catch(() => {})
    root.style.removeProperty(clipProperty)
    delete root.dataset.themeViewTransition
    style.remove()
    canvas.remove()
  }
}

export function ThemeToggle({ quick = false }: { quick?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme()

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
      onClick={() => void playFlameOn(() => flushSync(() => setTheme(resolvedTheme === "dark" ? "light" : "dark")), quick)}
    />
  )
}
