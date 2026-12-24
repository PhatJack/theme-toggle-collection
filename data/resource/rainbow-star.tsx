"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import type { MouseEvent } from "react"
import { flushSync } from "react-dom"
import { GlassButton } from "@/components/liquid-glass/glass-button"

import {
  Color,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
} from "three"

export type ThemeMotion = {
  accent: string
}

export const commitAt = 0.82

export const fragmentShader = `
  varying vec2 vUv;
  uniform vec2 uOrigin;
  uniform float uAspect;
  uniform float uProgress;
  uniform float uCommitAt;
  uniform float uDark;
  uniform vec3 uAccent;

  float hash(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
  }

  vec3 rainbowColor(float band) {
    if (band > 0.77) return vec3(0.58, 0.20, 0.88);
    if (band > 0.52) return vec3(0.02, 0.63, 0.92);
    if (band > 0.15) return vec3(0.19, 0.78, 0.29);
    if (band > -0.22) return vec3(1.0, 0.82, 0.07);
    if (band > -0.60) return vec3(1.0, 0.43, 0.04);
    return vec3(0.98, 0.12, 0.23);
  }

  float starEdge(vec2 point, float radius) {
    // Intersect the pixel's ray with the edge between two alternating points.
    float angle = atan(point.y, point.x) - 1.22;
    float sector = angle / 0.628319;
    float offset = fract(sector) * 0.628319;
    float outer = mod(floor(sector), 2.0);
    float a = mix(1.0, 0.47, outer);
    float b = mix(0.47, 1.0, outer);
    float edge = sin(0.628319) / (sin(0.628319 - offset) / a + sin(offset) / b);
    return length(point) - radius * edge;
  }

  vec4 rainbowStar(vec2 uv, float t) {
    vec2 viewport = vec2(uAspect, 1.0);
    vec2 axis = normalize(viewport);
    vec2 normal = vec2(-axis.y, axis.x);
    vec2 p = (uv - 0.5) * viewport;
    float span = length(viewport);
    float along = dot(p, axis) / span + 0.5;
    float across = dot(p, normal);
    float travel = t / uCommitAt;
    float flight = min(travel, 1.0);
    float head = mix(-0.08, 1.18, travel);
    float radius = mix(0.038, 0.24, pow(flight, 1.4)) * min(uAspect, 1.0);

    // Pin the tip under the star. The trail only opens up farther behind it.
    float behind = head - along;
    float distanceBehind = behind * span;
    float taper = mix(0.3, 1.0, 1.0 - clamp(behind, 0.0, 1.0));
    float spread = mix(radius * 0.67 * taper, (uAspect / span) * 1.045, pow(flight, 3.2));
    float width = mix(radius * 0.18, spread, smoothstep(radius * 0.18, radius, distanceBehind));
    float ribbon = across / width;
    float trail = (1.0 - smoothstep(0.98, 1.0, abs(ribbon))) *
      smoothstep(0.0, radius * 0.08, distanceBehind);
    vec3 ink = vec3(0.055, 0.028, 0.095);
    vec3 color = mix(rainbowColor(ribbon), ink, smoothstep(0.97, 0.99, abs(ribbon)));

    // Small four-point sparks sit outside the rainbow.
    vec2 grid = vec2(along * span, across) * 12.0;
    float seed = hash(floor(grid));
    vec2 glint = abs(fract(grid) - vec2(0.3 + seed * 0.4, 0.5));
    float spark = 1.0 - smoothstep(0.40, 0.48, sqrt(glint.x) + sqrt(glint.y));
    spark *= step(0.71, seed) * step(1.2, abs(ribbon)) * step(abs(ribbon), 2.4);
    spark *= smoothstep(0.0, 0.06, behind) * (1.0 - smoothstep(0.35, 0.6, behind));

    vec2 center = axis * ((head - 0.5) * span);
    vec2 point = p - center;
    float edge = starEdge(point, radius);
    float aa = max(fwidth(edge), 0.0005);
    float star = 1.0 - smoothstep(-aa, aa, edge);
    float fill = 1.0 - smoothstep(-aa, aa, edge + radius * 0.075);
    vec3 gold = mix(vec3(1.0, 0.55, 0.035), vec3(1.0, 0.93, 0.31),
      smoothstep(-0.7, 0.7, point.y / radius));
    vec3 starColor = mix(ink, gold, fill);

    vec3 pigment = mix(vec3(0.50, 0.74, 1.0) * spark, color, trail);
    pigment = mix(pigment, starColor, star);
    float alpha = 1.0 - (1.0 - spark) * (1.0 - trail) * (1.0 - star);
    float fade = 1.0 - smoothstep(uCommitAt + 0.02, 1.0, t);
    return vec4(pigment / max(alpha, 0.001), alpha * fade);
  }

  void main() {
    gl_FragColor = rainbowStar(vUv, uProgress);
    #include <colorspace_fragment>
  }
`

function createStage() {
  const canvas = document.createElement("canvas")
  const context = canvas.getContext("webgl2", { alpha: true, antialias: false })
  if (!context) return null

  canvas.className = "pointer-events-none fixed inset-0 z-[9999] size-full"
  canvas.setAttribute("aria-hidden", "true")
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: false })
  renderer.setClearColor(0, 0)
  renderer.debug.onShaderError = () => {
    throw new Error("Could not compile the theme motion shader")
  }
  const uniforms = {
    uProgress: { value: 0 },
    uCommitAt: { value: 0.5 },
    uOrigin: { value: new Vector2() },
    uAspect: { value: 1 },
    uAccent: { value: new Color() },
    uDark: { value: 0 },
  }
  const material = new ShaderMaterial({
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader,
  })
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 2)
  camera.position.z = 1
  const scene = new Scene()
  scene.add(new Mesh(new PlaneGeometry(2, 2), material))
  return { canvas, renderer, scene, uniforms, camera }
}

let stage: ReturnType<typeof createStage> | undefined
let stop: (() => void) | undefined

export function playThemeMotion(
  motion: ThemeMotion,
  point: { x: number; y: number },
  dark: boolean,
  commit: () => void,
  quick = false
) {
  stop?.()
  if (stage === undefined) stage = createStage()
  if (!stage || stage.renderer.getContext().isContextLost()) {
    commit()
    return
  }

  const { canvas, renderer, scene, uniforms, camera } = stage
  canvas.dataset.themeMotion = "8"
  uniforms.uOrigin.value.set(point.x, point.y)
  uniforms.uAccent.value.set(motion.accent)
  uniforms.uDark.value = Number(dark)
  uniforms.uCommitAt.value = commitAt
  document.body.append(canvas)

  const duration = quick ? 920 : 1150
  let frame = 0
  let started: number | undefined
  let changed = false
  let width = 0
  let height = 0

  function apply() {
    if (changed) return
    changed = true
    commit()
  }

  function finish() {
    cancelAnimationFrame(frame)
    canvas.removeEventListener("webglcontextlost", fail)
    canvas.remove()
    stop = undefined
  }

  function fail() {
    finish()
    apply()
  }

  function draw(now: number) {
    started ??= now
    let progress = Math.min((now - started) / duration, 1)
    if (!changed && progress >= commitAt - 0.02) {
      progress = commitAt
      started = now - progress * duration
    }
    if (innerWidth !== width || innerHeight !== height) {
      width = innerWidth
      height = innerHeight
      const ratio = Math.min(devicePixelRatio, 1.4, Math.sqrt(2_100_000 / (width * height)))
      renderer.setPixelRatio(ratio)
      renderer.setSize(width, height, false)
      uniforms.uAspect.value = width / height
    }
    uniforms.uProgress.value = progress

    try {
      renderer.render(scene, camera)
    } catch {
      fail()
      return
    }

    if (progress >= commitAt) apply()
    if (progress < 1) frame = requestAnimationFrame(draw)
    else finish()
  }

  stop = finish
  canvas.addEventListener("webglcontextlost", fail, { once: true })
  frame = requestAnimationFrame(draw)
}

const accent = "#ffb547"

export function ThemeToggle({ quick = false, gpu = true }: { quick?: boolean; gpu?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme()

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    const nextTheme = resolvedTheme === "dark" ? "light" : "dark"
    const change = () => flushSync(() => setTheme(nextTheme))
    if (!gpu || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      change()
      return
    }
    try {
      const bounds = event.currentTarget.getBoundingClientRect()
      const point = {
        x: (bounds.left + bounds.width / 2) / window.innerWidth,
        y: 1 - (bounds.top + bounds.height / 2) / window.innerHeight,
      }
      playThemeMotion({ accent }, point, nextTheme === "dark", change, quick)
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
