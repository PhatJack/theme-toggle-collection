"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { flushSync } from "react-dom"

import { GlassButton } from "@/components/liquid-glass/glass-button"

const accent = "#67668f"
const tau = Math.PI * 2
const clamp = (value: number) => Math.min(1, Math.max(0, value))
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount
const smooth = (value: number) => value * value * (3 - 2 * value)
const point = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`
const polygon = (points: string[]) => `M${points.join("L")}Z`

type Point = { x: number; y: number }
type Grip = Point & { from: Point; start: number; twist: number; phase: number }

function contour(points: Point[]) {
  const midpoint = (a: Point, b: Point) => point((a.x + b.x) / 2, (a.y + b.y) / 2)
  return `M${midpoint(points[points.length - 1], points[0])}${points.map((p, index) =>
    `Q${point(p.x, p.y)} ${midpoint(p, points[(index + 1) % points.length])}`).join("")}Z`
}

function pickGrips(width: number, height: number, origin: Point) {
  const columns = Math.max(2, Math.min(6, Math.round(4 * Math.sqrt(width / height))))
  const rows = Math.max(2, Math.ceil(17 / columns))
  const cellWidth = width / columns
  const cellHeight = height / rows
  const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
  const content = Array.from(document.querySelectorAll("h1, h2, h3, p, button, img, figure"))
    .map((element) => element.getBoundingClientRect())
    .filter((bounds) => bounds.width && bounds.height && bounds.bottom > 0 && bounds.top < height)

  const targets = Array.from({ length: rows * columns }, (_, index) => {
    const x = (index % columns + 0.5) * cellWidth
    const y = (Math.floor(index / columns) + 0.5) * cellHeight
    const aim = { x: x + (Math.random() - 0.5) * cellWidth * 0.48, y: y + (Math.random() - 0.5) * cellHeight * 0.48 }
    // Use visible content near each landing point. Keep the grid as a fallback for blank areas.
    const nearby = content.filter((bounds) => aim.x > bounds.left - 24 && aim.x < bounds.right + 24
      && Math.abs(bounds.top + bounds.height / 2 - y) < cellHeight * 0.28)
    const hit = nearby[Math.floor(Math.random() * nearby.length)]
    const target = hit ? { x: aim.x, y: hit.top + hit.height / 2 } : aim
    return { ...target, order: Math.random() + 0.30 * distance(target, origin) / Math.hypot(width, height) }
  }).sort((a, b) => a.order - b.order)

  const grips: Grip[] = []
  for (const [index, target] of targets.entries()) {
    const parents = grips.filter((grip) => grip.start < 0.05 + index / targets.length * 0.53 - 0.10)
    const from = parents.length === 0 ? origin
      : parents.reduce((nearest, grip) => distance(grip, target) < distance(nearest, target) ? grip : nearest)
    grips.push({
      x: target.x, y: target.y, from,
      start: 0.045 + index / targets.length * 0.54,
      twist: (0.19 + Math.random() * 0.23) * (Math.random() < 0.5 ? -1 : 1),
      phase: Math.random() * tau,
    })
  }
  return { grips, cellWidth, cellHeight }
}

function drawVenom(
  { grips, cellWidth, cellHeight }: ReturnType<typeof pickGrips>,
  progress: number
) {
  let patches = ""
  let tendrils = ""
  let holes = ""
  const unit = Math.min(cellWidth, cellHeight)

  // ponytail: Stretch a patch toward its parent, then let it settle in place. Use a mesh only if page content needs to deform too.
  for (const { x, y, from, start, twist, phase } of grips) {
    const flight = clamp((progress - start) / 0.16)
    if (flight === 0) continue
    const grip = clamp((progress - start - 0.16) / 0.14)
    const spread = smooth(clamp((progress - Math.max(start + 0.19, 0.58)) / 0.26))
    const tug = Math.sin(grip * Math.PI) * (1 - spread)
    const dx = x - from.x
    const dy = y - from.y
    const length = Math.max(1, Math.hypot(dx, dy))
    const nx = -dy / length
    const ny = dx / length
    const bend = Math.min(length, 420) * twist * (1 - 0.45 * tug)
    const reach = 1 - (1 - flight) ** 1.55
    const fade = 1 - spread
    const thickness = unit * (0.021 + 0.049 * Math.abs(Math.sin(phase)) ** 2) * fade
    const strand = (branch: number, t: number, offset: number) => {
      const along = (branch * 0.26 + (1 - branch * 0.26) * t) * reach * (1 - tug * 0.075)
      const sway = Math.sin(along * Math.PI) * bend + Math.sin(along * tau + phase) * Math.min(length * 0.085, 18) * Math.sin(along * Math.PI)
        + branch * Math.sin(t * 2.34) * thickness * 5.8
      return point(from.x + dx * along + nx * (sway + offset), from.y + dy * along + ny * (sway + offset))
    }
    const edge = (t: number) => thickness * (0.28 + 1.6 * Math.sin(t * 12 + phase) ** 4)
      * (0.65 + 0.35 * t) * (0.1 + 0.9 * Math.sin(t * Math.PI) ** 0.55)
    const ribbon = (branch: number, left: (t: number) => number, right: (t: number) => number) => {
      const steps = Array.from({ length: 41 }, (_, index) => index / 40)
      return polygon(steps.map((t) => strand(branch, t, left(t)))
        .concat(steps.reverse().map((t) => strand(branch, t, right(t)))))
    }
    tendrils += ribbon(0, edge, (t) => -edge(t) * 0.72)
    tendrils += ribbon(Math.sign(twist), (t) => edge(t) * 0.26, (t) => -edge(t) * 0.18)

    if (grip === 0) continue
    const open = smooth(grip)
    const cx = mix(x, from.x, tug * 0.10)
    const cy = mix(y, from.y, tug * 0.10)
    const rx = open * cellWidth * (0.40 + 0.14 * Math.sin(phase) + spread * 1.03)
    const ry = open * cellHeight * (0.35 + 0.11 * Math.cos(phase) + spread * 1.03)
    patches += contour(Array.from({ length: 64 }, (_, index) => {
      const angle = index * tau / 64
      const ragged = 1 + 0.20 * Math.sin(angle * 3 + phase) + 0.15 * Math.sin(angle * 7 - phase)
        + 0.11 * Math.sin(angle * 13 + phase) + 0.07 * Math.sin(angle * 23)
      const pull = Math.max(0, (-dx * Math.cos(angle) - dy * Math.sin(angle)) / length) ** 3 * tug * unit * 0.36
      return { x: cx + Math.cos(angle) * (rx * ragged + pull), y: cy + Math.sin(angle) * (ry * ragged + pull) }
    }))
    for (let hole = 0; hole < 3; hole++) {
      const angle = phase + hole * 2.4
      const hx = cx + Math.cos(angle) * rx * 0.74
      const hy = cy + Math.sin(angle) * ry * 0.74
      const size = (1 - smooth(spread)) * open * unit * (0.035 + hole * 0.014)
      holes += contour(Array.from({ length: 14 }, (_, index) => {
        const turn = index * tau / 14
        const rim = size * (0.82 + Math.sin(turn * 3 + phase) * 0.22)
        return { x: hx + Math.cos(turn) * rim * 1.7, y: hy + Math.sin(turn) * rim }
      }))
    }
  }

  return { patches, tendrils, holes }
}

async function createVenomSurface(width: number, height: number) {
  const THREE = await import("three")
  const canvas = document.createElement("canvas")
  const context = canvas.getContext("webgl2", { alpha: true, antialias: false })
  if (!context) return null
  const field = document.createElement("canvas")
  const paint = field.getContext("2d")
  if (!paint) return null
  const scale = Math.min(1, Math.sqrt(720_000 / (width * height)))
  field.width = Math.max(1, Math.round(width * scale))
  field.height = Math.max(1, Math.round(height * scale))
  paint.scale(field.width / width, field.height / height)

  const renderer = new THREE.WebGLRenderer({ canvas, context })
  renderer.setPixelRatio(scale)
  renderer.setSize(width, height, false)
  renderer.setClearColor(0, 0)
  renderer.debug.onShaderError = () => { throw new Error("Could not compile the Venom surface") }

  const texture = new THREE.CanvasTexture(field)
  texture.minFilter = THREE.LinearMipmapLinearFilter
  const uniforms = {
    field: { value: texture },
    pixel: { value: new THREE.Vector2(1 / field.width, 1 / field.height) },
    motion: { value: 0 },
    opacity: { value: 0 },
  }
  const geometry = new THREE.PlaneGeometry(2, 2)
  const material = new THREE.ShaderMaterial({
    uniforms,
    glslVersion: THREE.GLSL3,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      out vec2 surfaceUv;
      void main() {
        surfaceUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      in vec2 surfaceUv;
      out vec4 color;
      uniform sampler2D field;
      uniform vec2 pixel;
      uniform float motion;
      uniform float opacity;

      // Red holds the sheets. Green holds thicker strands and their raised menisci.
      float elevation(vec2 uv) {
        vec2 fine = textureLod(field, uv, 0.9).rg;
        vec2 bevel = textureLod(field, uv, 2.2).rg;
        vec2 swell = textureLod(field, uv, 3.6).rg;
        vec2 p = uv / pixel;
        float folds = sin(p.x * .094 + p.y * .036 + sin(p.y * .042 - motion * 3.) * 2.)
          * sin(p.y * .075 - p.x * .043 + motion * 2.);
        return dot(fine, vec2(.7, 1.6)) + dot(bevel, vec2(1.7, 5.2))
          + dot(swell, vec2(3.8, 8.8)) + folds * (.45 * fine.r + .95 * bevel.g);
      }

      void main() {
        vec2 uv = surfaceUv;
        vec2 ink = texture(field, uv).rg;
        vec2 blur = textureLod(field, uv + vec2(-2., 3.) * pixel, 2.4).rg;
        float shadow = max(blur.r, blur.g) * .29 * (1. - max(ink.r, ink.g));
        if (max(max(ink.r, ink.g), shadow) < .002) discard;

        vec2 offset = pixel * 1.35;
        float dx = elevation(uv + vec2(offset.x, 0.)) - elevation(uv - vec2(offset.x, 0.));
        float dy = elevation(uv + vec2(0., offset.y)) - elevation(uv - vec2(0., offset.y));
        vec3 normal = normalize(vec3(-dx, -dy, 2.7));
        vec3 light = normalize(vec3(-.59 + sin(motion * 4.) * .16, .65, .52));
        float broad = pow(max(0., dot(normal, normalize(light + vec3(0., 0., 1.)))), 9.);
        float sharp = pow(max(0., dot(normal, normalize(light + vec3(0., 0., 1.)))), 62.);
        float rim = pow(max(0., 1. - normal.z), 1.5);
        float edge = smoothstep(.045, .47, length(vec2(dx, dy)) * .44);
        vec3 wet = vec3(.019, .021, .034) + vec3(.15, .21, .31) * broad
          + vec3(.61, .73, .92) * sharp + vec3(.11, .15, .24) * rim;
        float surface = max(ink.g * .95, ink.r * (.055 + .63 * edge + .28 * sharp));
        color = vec4(mix(vec3(.008, .009, .015), wet, smoothstep(.01, .24, surface)),
          clamp(surface + shadow, 0., 1.) * opacity);
      }
    `,
  })
  const scene = new THREE.Scene()
  scene.add(new THREE.Mesh(geometry, material))
  const camera = new THREE.Camera()
  const dispose = () => {
    geometry.dispose()
    material.dispose()
    texture.dispose()
    renderer.dispose()
  }
  try {
    renderer.compile(scene, camera)
  } catch {
    dispose()
    return null
  }

  return {
    canvas,
    draw(shape: ReturnType<typeof drawVenom>, growth: number) {
      // ponytail: Reuse the reveal contours as a height field. Add a mesh only for effects that need a moving camera.
      paint.fillStyle = "#000"
      paint.fillRect(0, 0, width, height)
      paint.fillStyle = "#f00"
      paint.fill(new Path2D(shape.patches))
      paint.fillStyle = "#000"
      paint.fill(new Path2D(shape.holes))
      paint.globalCompositeOperation = "lighter"
      paint.fillStyle = "#0f0"
      paint.fill(new Path2D(shape.tendrils))
      paint.globalCompositeOperation = "source-over"
      texture.needsUpdate = true
      uniforms.motion.value = growth
      uniforms.opacity.value = 1 - smooth(clamp((growth - 0.81) / 0.15))
      renderer.render(scene, camera)
    },
    dispose,
  }
}

export async function playVenom(control: HTMLElement, toDark: boolean, change: () => void, quick = false, gpu = true) {
  const root = document.documentElement
  if (document.querySelector("[data-theme-view-transition], [data-sweep-band], canvas[data-theme-motion]")) return
  if (!document.startViewTransition || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    change()
    return
  }

  const width = root.clientWidth
  const height = innerHeight
  if (!width || !height) {
    change()
    return
  }

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg")
  svg.setAttribute("width", "0")
  svg.setAttribute("height", "0")
  svg.setAttribute("aria-hidden", "true")
  svg.style.cssText = "position:fixed;pointer-events:none"
  svg.innerHTML = `
    <mask id="theme-venom-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}">
      <rect width="${width}" height="${height}" fill="${toDark ? "black" : "white"}"/>
      <path data-venom-patches fill="white"/><path fill="white"/><path fill="black"/>
    </mask>
  `
  const [patches, tendrils, holes] = svg.querySelectorAll("path")
  const backdrop = svg.querySelector("rect")
  const bounds = control.getBoundingClientRect()
  const targets = pickGrips(width, height, {
    x: Math.max(0, Math.min(width, bounds.left + bounds.width / 2)),
    y: Math.max(0, Math.min(height, bounds.top + bounds.height / 2)),
  })
  const scope = 'html[data-theme-view-transition="venom"]'
  const style = document.createElement("style")
  const duration = quick ? 950 : 2050
  style.textContent = `
    @keyframes venom-hold { from { opacity: 1 } to { opacity: 1 } }
    ${scope}::view-transition-old(root),
    ${scope}::view-transition-new(root), ${scope}::view-transition-new(venom-sheen) {
      animation: none; mix-blend-mode: normal;
    }
    ${scope}::view-transition-${toDark ? "new" : "old"}(root) {
      z-index: 1; mask: url(#theme-venom-mask);
    }
    ${scope}::view-transition-group(root) { animation: venom-hold 30s linear both; }
    ${scope}::view-transition-group(venom-sheen) { z-index: 2; animation: none; }
    ${scope}::view-transition { pointer-events: none }
  `
  let transition: ViewTransition | undefined
  let surface: Awaited<ReturnType<typeof createVenomSurface>> = null
  let frame = 0
  const events = new AbortController()
  try {
    root.dataset.themeViewTransition = "venom"
    if (gpu) surface = await createVenomSurface(width, height).catch(() => null)
    const canvas = surface?.canvas
    if (canvas) {
      canvas.dataset.venomSheen = "three"
      canvas.dataset.glassSkip = ""
      canvas.setAttribute("aria-hidden", "true")
      canvas.style.cssText = `position:fixed;inset:0;width:${width}px;height:${height}px;pointer-events:none;view-transition-name:venom-sheen`
    }
    document.head.append(style)
    document.body.append(svg)
    transition = document.startViewTransition(() => {
      change()
      if (canvas) document.body.append(canvas)
    })
    await transition.ready

    await new Promise<void>((resolve, reject) => {
      for (const event of ["scroll", "resize", "pagehide", "visibilitychange"]) {
        window.addEventListener(event, () => resolve(), { signal: events.signal })
      }
      canvas?.addEventListener("webglcontextlost", () => resolve(), { signal: events.signal })
      void transition?.finished.then(resolve, reject)
      const start = performance.now()
      const draw = (now: number) => {
        try {
          const progress = clamp((now - start) / duration)
          const growth = toDark ? progress : 1 - progress
          const covered = growth >= 0.96
          const shape = drawVenom(targets, growth)
          surface?.draw(shape, growth)
          backdrop?.setAttribute("fill", covered ? "white" : "black")
          patches.setAttribute("d", shape.patches)
          tendrils.setAttribute("d", shape.tendrils)
          holes.setAttribute("d", covered ? "" : shape.holes)
          if (progress < 1) frame = requestAnimationFrame(draw)
          else frame = requestAnimationFrame(() => resolve())
        } catch (error) {
          reject(error)
        }
      }
      draw(start)
    })
  } catch {
    if (!transition) change()
  } finally {
    events.abort()
    cancelAnimationFrame(frame)
    transition?.skipTransition()
    await transition?.finished.catch(() => {})
    delete root.dataset.themeViewTransition
    style.remove()
    svg.remove()
    surface?.canvas.remove()
    surface?.dispose()
  }
}

export function ThemeToggle({ quick = false, gpu = true }: { quick?: boolean; gpu?: boolean }) {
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
      onClick={(event) => {
        const toDark = resolvedTheme !== "dark"
        void playVenom(event.currentTarget, toDark, () => flushSync(() => setTheme(toDark ? "dark" : "light")), quick, gpu)
      }}
    />
  )
}
