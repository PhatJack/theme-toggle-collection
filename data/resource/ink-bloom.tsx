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

export const commitAt = 0.5

export const fragmentShader = `
  varying vec2 vUv;
  uniform vec2 uOrigin;
  uniform float uAspect;
  uniform float uProgress;

  uniform float uDark;
  uniform vec3 uAccent;

  float hash(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x),
      mix(hash(cell + vec2(0.0, 1.0)), hash(cell + 1.0), f.x),
      f.y
    );
  }

  void main() {
    float t = uProgress;
    vec2 uv = vUv;
    vec2 p = (uv - uOrigin) * vec2(uAspect, 1.0);
    float distanceFromOrigin = length(p);
    float radial = distanceFromOrigin / length(vec2(uAspect, 1.0));

    // Turbulence pushes a multiscale ink edge unevenly across the page.
    float ink = noise(p * 7.0 + t * 1.8) * 0.65;
    ink += noise(p * 22.0 - t * 1.5) * 0.25 + noise(p * 51.0) * 0.1;
    float field = radial * 0.74 + ink * 0.34;
    float light = 0.24 + 0.72 * smoothstep(0.18, 0.76, ink);
    float hue = ink * 3.3;

    // The canvas fully covers the page while the real DOM switches theme.
    float coverage = smoothstep(0.0, 0.46, t) - smoothstep(0.54, 1.0, t);
    field = clamp(field, 0.0, 1.0);
    if (t > 0.54) field = 1.0 - field;
    float edge = mix(-0.11, 1.11, coverage) - field;
    float alpha = smoothstep(-0.085, 0.045, edge);
    float highlight = exp(-36.0 * abs(edge + 0.015));

    vec3 spectrum = 0.58 + 0.42 * cos(hue + vec3(0.0, 2.1, 4.2));
    vec3 base = mix(vec3(0.88, 0.90, 0.98), vec3(0.009, 0.018, 0.055), uDark);
    vec3 pigment = mix(uAccent, spectrum, 0.32);
    vec3 color = mix(base, pigment, 0.28 + 0.56 * light);
    color += vec3(0.35, 0.44, 0.65) * highlight;
    gl_FragColor = vec4(color, alpha);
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
  canvas.dataset.themeMotion = "4"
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

const accent = "#e766a7"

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
