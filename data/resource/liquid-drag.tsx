"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { flushSync } from "react-dom"
import { Camera, CanvasTexture, Mesh, PlaneGeometry, Scene, ShaderMaterial, SRGBColorSpace, WebGLRenderer } from "three"

import { drawDom } from "@/components/liquid-glass/dom-snapshot"
import { GlassButton } from "@/components/liquid-glass/glass-button"

const accent = "#ae8cff"
const clipProperty = "--liquid-drag-clip"
export type LiquidDragPosition = "top" | "left" | "bottom" | "right"

// Inspired by React Bits Liquid Drag: https://reactbits.dev/components/liquid-drag
const fragmentShader = `
  varying vec2 vUv;
  uniform sampler2D uOld;
  uniform sampler2D uNew;
  uniform float uFront, uProgress, uAnchor, uWidth, uDirection;
  uniform bool uVertical;

  float bell(float x) { return exp(-x * x); }

  vec3 refractPage(sampler2D page, vec2 uv, vec2 offset) {
    return vec3(texture2D(page, uv + offset).r, texture2D(page, uv).g, texture2D(page, uv - offset).b);
  }

  void main() {
    vec2 screen = vec2(vUv.x, 1.0 - vUv.y);
    vec2 axes = uVertical ? screen.yx : screen;
    float y = axes.y;
    float dy = y - uAnchor;
    float bow = sin(uProgress * 3.14159265);
    // Keep this curve in sync with the clip on the real old-page snapshot.
    float curve = bow * (0.105 * exp(-13.0 * dy * dy) + 0.035 * sin(y * 6.2831853 - uProgress * 3.0));
    float along = uDirection > 0.0 ? axes.x : 1.0 - axes.x;
    float distance = (along - uFront - curve) / uWidth;
    if (abs(distance) >= 1.32) discard;
    float lens = bell(distance * (distance < 0.0 ? 0.92 : 1.42));
    float bend = (distance * 0.92 + 0.10 * sin(y * 12.0 - distance * 3.0)) * lens;
    vec2 warp = vec2(uDirection * bend * uWidth, -dy * lens * 0.055);
    float split = uDirection * uWidth * lens * (0.034 + abs(bend) * 0.11);
    vec2 offset = vec2(split, -split * 0.18);
    vec2 sampleAt = vUv + (uVertical ? warp.yx : warp) * vec2(1.0, -1.0);
    offset = (uVertical ? offset.yx : offset) * vec2(1.0, -1.0);
    float reveal = 1.0 - smoothstep(-0.025, 0.025, distance);
    vec3 color = mix(refractPage(uOld, sampleAt, offset), refractPage(uNew, sampleAt, offset), reveal);

    float glint = 0.20 * bell((distance + 0.57) * 17.0) + 0.14 * bell((distance - 0.32) * 24.0);
    color += vec3(0.74, 0.88, 1.0) * glint * (0.6 + 0.4 * sin(y * 9.0 + uProgress * 4.0));
    gl_FragColor = vec4(color, 1.0 - smoothstep(0.78, 1.32, abs(distance)));
    #include <colorspace_fragment>
  }
`

function capture(width: number, height: number, scale: number) {
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))
  const context = canvas.getContext("2d")
  if (!context) throw new Error("Could not capture the page for Liquid Drag")
  context.scale(canvas.width / width, canvas.height / height)
  context.fillStyle = getComputedStyle(document.body).backgroundColor
  context.fillRect(0, 0, width, height)
  drawDom(context, document.body, {
    origin: { left: 0, top: 0 },
    region: { left: 0, top: 0, right: width, bottom: height },
    skip: (element) => element.hasAttribute("data-glass-skip"),
  })
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

export async function playLiquidDrag(
  control: HTMLElement,
  theme: "light" | "dark",
  change: () => void,
  quick = false,
  position: LiquidDragPosition = theme === "dark" ? "left" : "right",
) {
  const root = document.documentElement
  if (root.hasAttribute("data-theme-view-transition") || document.querySelector("[data-sweep-band], canvas[data-theme-motion]")) return
  if (typeof document.startViewTransition !== "function" || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    change()
    return
  }

  const width = root.clientWidth
  const height = root.clientHeight
  const ratio = Math.min(devicePixelRatio, 1.4, Math.sqrt(2_100_000 / (width * height)))
  const vertical = position === "top" || position === "bottom"
  const forward = position === "top" || position === "left"
  const lensWidth = Math.min(122 / (vertical ? height : width), 0.19)
  const bounds = control.getBoundingClientRect()
  const crossCenter = vertical ? (bounds.left + bounds.width / 2) / width : (bounds.top + bounds.height / 2) / height
  const anchor = Math.max(0.1, Math.min(0.9, crossCenter))
  const canvas = document.createElement("canvas")
  canvas.dataset.themeMotion = "liquid-drag"
  canvas.setAttribute("aria-hidden", "true")
  canvas.setAttribute("data-glass-skip", "")
  canvas.style.cssText = "position:fixed;inset:0;pointer-events:none;view-transition-name:liquid-drag-lens"
  const style = document.createElement("style")
  const scope = 'html[data-theme-view-transition="liquid-drag"]'
  style.textContent = `
    @keyframes liquid-drag-hold { from { opacity: 1; } to { opacity: 1; } }
    ${scope}::view-transition-group(root),
    ${scope}::view-transition-old(root), ${scope}::view-transition-new(root),
    ${scope}::view-transition-new(liquid-drag-lens) { animation: none; mix-blend-mode: normal; }
    ${scope}::view-transition-old(root) { z-index: 1; clip-path: var(${clipProperty}, none); }
    ${scope}::view-transition-group(liquid-drag-lens) { animation: liquid-drag-hold 2s linear both; z-index: 2; }
    ${scope}::view-transition { pointer-events: none; }
  `

  const uniforms = {
    uOld: { value: null as CanvasTexture | null },
    uNew: { value: null as CanvasTexture | null },
    uFront: { value: 0 },
    uProgress: { value: 0 },
    uAnchor: { value: anchor },
    uWidth: { value: lensWidth },
    uDirection: { value: forward ? 1 : -1 },
    uVertical: { value: vertical },
  }
  const geometry = new PlaneGeometry(2, 2)
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
  const scene = new Scene()
  const camera = new Camera()
  const quad = new Mesh(geometry, material)
  quad.frustumCulled = false
  scene.add(quad)

  let renderer: WebGLRenderer | undefined
  let transition: ViewTransition | undefined
  let frame = 0
  const events = new AbortController()
  try {
    const context = canvas.getContext("webgl2", { alpha: true, antialias: false })
    if (!context) {
      change()
      return
    }
    const lens = new WebGLRenderer({ canvas, context, alpha: true, antialias: false })
    renderer = lens
    lens.debug.onShaderError = () => { throw new Error("Could not compile the Liquid Drag lens") }
    lens.setPixelRatio(ratio)
    lens.setSize(width, height)
    uniforms.uOld.value = capture(width, height, ratio)

    root.dataset.themeViewTransition = "liquid-drag"
    document.head.append(style)
    transition = document.startViewTransition(() => {
      change()
      uniforms.uNew.value = capture(width, height, ratio)
      document.body.append(canvas)
    })
    await transition.ready

    // ponytail: Approximate the curved clip with 25 samples. Native snapshots keep the rest of the page sharp.
    const far = forward ? 1 : 0
    const point = (along: number, across: number) => {
      const x = vertical ? across : along
      const y = vertical ? along : across
      return `${(x * 100).toFixed(3)}% ${(y * 100).toFixed(3)}%`
    }
    const draw = (progress: number) => {
      const eased = progress * progress * (3 - 2 * progress)
      const margin = 1.4 * lensWidth + 0.15
      const front = -margin + (1 + 2 * margin) * eased
      const bow = Math.sin(progress * Math.PI)
      const edge = Array.from({ length: 25 }, (_, index) => {
        const across = 1 - index / 24
        const curve = bow * (0.105 * Math.exp(-13 * (across - anchor) ** 2) + 0.035 * Math.sin(across * 2 * Math.PI - progress * 3))
        return point(forward ? front + curve : 1 - front - curve, across)
      })
      root.style.setProperty(clipProperty, `polygon(${point(far, 0)}, ${point(far, 1)}, ${edge.join(", ")})`)
      uniforms.uFront.value = front
      uniforms.uProgress.value = progress
      lens.render(scene, camera)
    }
    draw(0)
    await new Promise<void>((resolve, reject) => {
      const stop = () => resolve()
      for (const event of ["scroll", "resize", "pagehide"]) {
        window.addEventListener(event, stop, { signal: events.signal })
      }
      canvas.addEventListener("webglcontextlost", stop, { signal: events.signal })
      void transition?.finished.then(stop, stop)
      let start: number | undefined
      const tick = (now: number) => {
        start ??= now
        const progress = Math.min(1, (now - start) / (quick ? 800 : 1100))
        try {
          draw(progress)
          if (progress < 1) frame = requestAnimationFrame(tick)
          else resolve()
        } catch (error) {
          reject(error)
        }
      }
      frame = requestAnimationFrame(tick)
    })
  } catch {
    if (!transition) change()
  } finally {
    events.abort()
    cancelAnimationFrame(frame)
    transition?.skipTransition()
    await transition?.finished.catch(() => {})
    root.style.removeProperty(clipProperty)
    if (root.dataset.themeViewTransition === "liquid-drag") delete root.dataset.themeViewTransition
    style.remove()
    canvas.remove()
    uniforms.uOld.value?.dispose()
    uniforms.uNew.value?.dispose()
    geometry.dispose()
    material.dispose()
    renderer?.dispose()
    renderer?.forceContextLoss()
  }
}

export function ThemeToggle({ quick = false, gpu = true, position }: { quick?: boolean; gpu?: boolean; position?: LiquidDragPosition }) {
  const { resolvedTheme, setTheme } = useTheme()
  const theme = resolvedTheme === "dark" ? "light" : "dark"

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
      onClick={(event) => {
        const change = () => flushSync(() => setTheme(theme))
        if (gpu) void playLiquidDrag(event.currentTarget, theme, change, quick, position)
        else change()
      }}
    />
  )
}
