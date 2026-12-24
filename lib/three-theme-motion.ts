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

const duration = 920
const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 2)
camera.position.z = 1

const fragmentShader = `
  varying vec2 vUv;
  uniform vec2 uOrigin;
  uniform float uAspect;
  uniform float uProgress;
  uniform float uDark;
  uniform vec3 uAccent;
  uniform int uEffect;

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
    float angle = atan(p.y, p.x);
    float field = 0.0;
    float light = 0.0;
    float hue = 0.0;

    if (uEffect == 0) {
      // Slanted panels with a bright hinge and alternating illuminated faces.
      float axis = dot(uv, vec2(0.68, 0.32));
      float fold = fract(axis * 10.0 + 0.7 * t);
      field = axis + 0.07 * abs(fold * 2.0 - 1.0);
      light = 0.28 + 0.55 * fold + 0.17 * exp(-38.0 * abs(fold - 0.52));
      hue = axis * 1.8;
    } else if (uEffect == 1) {
      // A spiral tightens into a luminous well around the switch.
      float spiral = angle * 2.0 + distanceFromOrigin * 19.0 - 16.0 * t;
      field = radial + 0.16 * sin(spiral) * radial;
      light = 0.28 + 0.63 * pow(0.5 + 0.5 * cos(spiral), 3.0);
      light += 0.12 * exp(-8.0 * distanceFromOrigin);
      hue = distanceFromOrigin * 2.0;
    } else if (uEffect == 2) {
      // Layered curtain ribbons sweep down at different speeds.
      float wave = sin(uv.x * 8.0 + t * 6.0) * 0.12;
      wave += sin(uv.x * 19.0 - t * 4.0) * 0.045;
      field = 1.0 - uv.y + wave;
      float bands = sin((uv.y - wave) * 36.0 + uv.x * 5.0 - t * 11.0);
      light = 0.32 + 0.59 * pow(0.5 + 0.5 * bands, 2.0);
      hue = uv.x * 2.9;
    } else if (uEffect == 3) {
      // Folded diamond faces turn on in staggered rows.
      vec2 grid = vec2(p.x + p.y, p.x - p.y) * 11.0;
      vec2 face = fract(grid) - 0.5;
      field = (uv.x + 1.0 - uv.y) * 0.46 + 0.12 * hash(floor(grid));
      light = 0.32 + 0.50 * step(face.y, face.x);
      light *= 0.8 + 0.2 * (1.0 - abs(face.y) * 2.0);
      hue = hash(floor(grid)) * 2.0;
    } else if (uEffect == 4) {
      // Turbulence pushes a multiscale ink edge unevenly across the page.
      float ink = noise(p * 7.0 + t * 1.8) * 0.65;
      ink += noise(p * 22.0 - t * 1.5) * 0.25 + noise(p * 51.0) * 0.1;
      field = radial * 0.74 + ink * 0.34;
      light = 0.24 + 0.72 * smoothstep(0.18, 0.76, ink);
      hue = ink * 3.3;
    } else if (uEffect == 5) {
      // A train of interference rings rolls out from the switch.
      float wave = distanceFromOrigin * 43.0 - t * 20.0;
      float ring = sin(wave + 0.55 * sin(angle * 5.0));
      field = radial + 0.065 * ring;
      light = 0.27 + 0.68 * pow(0.5 + 0.5 * ring, 3.0);
      hue = radial * 4.0 + ring * 0.4;
    } else if (uEffect == 6) {
      // Voxel faces catch separate highlights as the tiles cross the screen.
      vec2 grid = uv * vec2(uAspect, 1.0) * 23.0;
      vec2 face = fract(grid);
      float tile = hash(floor(grid));
      field = uv.x * 0.77 + tile * 0.24;
      light = 0.26 + 0.48 * tile + 0.19 * step(0.89, face.y);
      light -= 0.13 * step(0.89, face.x);
      hue = tile * 2.3;
    } else {
      // Mirrored wedges rotate like the facets of a kaleidoscope.
      float wedge = abs(fract(angle * 1.27324 + t * 1.2) - 0.5) * 2.0;
      float facets = sin(distanceFromOrigin * 25.0 + wedge * 6.0 - t * 9.0);
      field = radial * 0.75 + wedge * 0.24;
      light = 0.29 + 0.54 * pow(0.5 + 0.5 * facets, 2.0);
      hue = wedge * 3.8 + distanceFromOrigin * 2.1;
    }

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
    uOrigin: { value: new Vector2() },
    uAspect: { value: 1 },
    uAccent: { value: new Color() },
    uEffect: { value: 0 },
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
  return { canvas, renderer, scene, uniforms }
}

let stage: ReturnType<typeof createStage> | undefined
let stop: (() => void) | undefined

export function playThemeMotion(
  motion: ThemeMotion,
  point: { x: number; y: number },
  dark: boolean,
  commit: () => void
) {
  stop?.()
  if (stage === undefined) stage = createStage()
  if (!stage || stage.renderer.getContext().isContextLost()) {
    commit()
    return
  }

  const { canvas, renderer, scene, uniforms } = stage
  canvas.dataset.themeMotion = String(motion.effect)
  uniforms.uOrigin.value.set(point.x, point.y)
  uniforms.uAccent.value.set(motion.accent)
  uniforms.uEffect.value = motion.effect
  uniforms.uDark.value = Number(dark)
  document.body.append(canvas)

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
    if (!changed && progress >= 0.48) {
      progress = 0.5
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

    if (progress >= 0.48) apply()
    if (progress < 1) frame = requestAnimationFrame(draw)
    else finish()
  }

  stop = finish
  canvas.addEventListener("webglcontextlost", fail, { once: true })
  frame = requestAnimationFrame(draw)
}
