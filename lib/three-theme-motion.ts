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
  effect: number
  accent: string
}

const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 2)
camera.position.z = 1

function createStage(fragmentShader: string) {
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
  const scene = new Scene()
  scene.add(new Mesh(new PlaneGeometry(2, 2), material))
  return { canvas, renderer, scene, uniforms, material }
}

let stage: ReturnType<typeof createStage> | undefined
let stop: (() => void) | undefined

export function playThemeMotion(
  motion: ThemeMotion,
  fragmentShader: string,
  commitAt: number,
  point: { x: number; y: number },
  dark: boolean,
  commit: () => void,
  quick = false
) {
  stop?.()
  if (stage === undefined) stage = createStage(fragmentShader)
  if (!stage || stage.renderer.getContext().isContextLost()) {
    commit()
    return
  }

  const { canvas, renderer, scene, uniforms, material } = stage
  if (material.fragmentShader !== fragmentShader) {
    material.fragmentShader = fragmentShader
    material.needsUpdate = true
  }
  canvas.dataset.themeMotion = String(motion.effect)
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
