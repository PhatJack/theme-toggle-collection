import type { ThemeMotion } from "@/lib/three-theme-motion"

export type ThemeVariantConfig = {
  name: string
  note: string
  accent: string
  author?: {
    name: string
    github?: `https://github.com/${string}`
  }
} & (
  | ThemeMotion
  | { sweep: "glass-sweep" | "glass-squeegee" }
  | { refraction: "liquid-drag" }
  | { viewTransition: "venom" | "flame-on" | "liquid-flood" | "black-hole" | "glass-shutter" | "stage-curtain" | "domino" }
)

// Register new effects here. The gallery renders one card per variant.
export const themeVariants = {
  venom: { name: "Venom", note: "Tendrils tear words and images from the page", accent: "#67668f", viewTransition: "venom", author: { name: "Siddharth Meena", github: "https://github.com/SiddDevZ/theme-fx" } },
  "flame-on": { name: "Flame On", note: "Fire climbs from bottom to top", accent: "#fb762e", viewTransition: "flame-on" },
  "liquid-drag": { name: "Liquid Drag", note: "Sideways liquid refraction", accent: "#ae8cff", refraction: "liquid-drag" },
  "glass-sweep": { name: "Glass Sweep", note: "Top-down color band", accent: "#806bf5", sweep: "glass-sweep" },
  "glass-squeegee": { name: "Glass Squeegee", note: "Top-down refracting lens", accent: "#42b9d8", sweep: "glass-squeegee" },
  "glass-shutter": { name: "Glass Shutter", note: "Panels close and reopen", accent: "#9d86ff", viewTransition: "glass-shutter" },
  "stage-curtain": { name: "Stage Curtain", note: "Velvet curtains and a sweeping spotlight", accent: "#d46785", viewTransition: "stage-curtain" },
  "liquid-flood": { name: "Liquid Flood", note: "Expanding liquid reveal", accent: "#8f7cff", viewTransition: "liquid-flood" },
  "black-hole": { name: "Black Hole", note: "Full-page spiral collapse", accent: "#ff9d3c", viewTransition: "black-hole" },
  domino: { name: "Domino", note: "Staggered forward flips", accent: "#e17a5c", viewTransition: "domino" },
  "prism-fold": { name: "Prism Fold", note: "Prismatic panels", effect: 0, accent: "#a478ff" },
  "gravity-well": { name: "Gravity Well", note: "Spiral distortion", effect: 1, accent: "#677afa" },
  "aurora-curtain": { name: "Aurora Curtain", note: "Light ribbons", effect: 2, accent: "#4acdad" },
  "diamond-grid": { name: "Crystal Void", note: "Reflective facets", effect: 3, accent: "#c37cff" },
  "ink-bloom": { name: "Ink Bloom", note: "Turbulent ink", effect: 4, accent: "#e766a7" },
  "orbit-rings": { name: "Orbit Rings", note: "Interference waves", effect: 5, accent: "#50bde8" },
  "pixel-drift": { name: "Pixel Drift", note: "Voxel tiles", effect: 6, accent: "#e99a55" },
  kaleidoscope: { name: "Kaleidoscope", note: "Mirrored spectrum", effect: 7, accent: "#e57be2" },
  "rainbow-star": { name: "Rainbow Star", note: "Growing shooting star", effect: 8, accent: "#ffb547" },
} as const satisfies Record<string, ThemeVariantConfig>

export type ThemeVariant = keyof typeof themeVariants
