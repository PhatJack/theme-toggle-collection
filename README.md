<div align="center">
  <img src="public/logo.webp" alt="" width="160" />
  <h1>Theme Flow</h1>
  <p><strong>Switch between light and dark, your way.</strong></p>
  <p>19 interactive, full-page theme transitions built with Three.js, Liquid Glass UI, and the View Transition API.</p>
  <p>
    <a href="https://github.com/PhatJack/theme-toggle-collection/stargazers"><img src="https://img.shields.io/github/stars/PhatJack/theme-toggle-collection?style=flat" alt="GitHub stars" /></a>
    <a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js-16-000000?logo=next.js" alt="Next.js 16" /></a>
    <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black" alt="React 19" /></a>
    <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind_CSS-v4-06b6d4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" /></a>
  </p>
  <p><a href="#highlights">Highlights</a> · <a href="#quick-start">Quick Start</a> · <a href="#transition-catalog">Catalog</a> · <a href="#props-reference">Props</a> · <a href="CONTRIBUTING.md">Contribute</a></p>
</div>

## Highlights

- **Full-page previews** — Try each transition directly in the gallery. Every switch changes the theme across the page.
- **Copy-ready source** — Copy the switch and its renderer as one file, then open **Usage** for a working example.
- **Reduced motion** — Theme changes apply immediately when the browser requests reduced motion.

## Quick Start

Requires Node.js 20.9+ and pnpm.

```bash
git clone https://github.com/PhatJack/theme-toggle-collection.git
cd theme-toggle-collection
pnpm install
pnpm dev
```

Open [localhost:3000](http://localhost:3000) to try the transitions. Press **D** to switch themes with the keyboard.

## Transition Catalog

| Transition | Variant | Effect |
| --- | --- | --- |
| Venom | `venom` | Glossy Three.js tendrils grab scattered parts of the page until the dark patches join |
| Flame On | `flame-on` | Fire rises from the bottom and reveals the new theme behind it |
| Liquid Drag | `liquid-drag` | A curved lens bends page content and splits colors along the theme boundary |
| Glass Sweep | `glass-sweep` | Top-down color band |
| Glass Squeegee | `glass-squeegee` | Narrow refracting lens that wipes from top to bottom |
| Glass Shutter | `glass-shutter` | Two glass panels meet in the center and open onto the new theme |
| Stage Curtain | `stage-curtain` | Velvet curtains close, a spotlight sweeps across, then the curtains open on the new theme |
| Liquid Flood | `liquid-flood` | Wavy reveal that expands from the switch to fill the viewport |
| Black Hole | `black-hole` | The old theme spirals into a black hole at the center of the viewport |
| Domino | `domino` | Visible blocks tip forward in sequence and rise in the new theme |
| Prism Fold | `prism-fold` | Prismatic panels |
| Gravity Well | `gravity-well` | Spiral distortion |
| Aurora Curtain | `aurora-curtain` | Light ribbons |
| Crystal Void | `diamond-grid` | Reflective facets |
| Ink Bloom | `ink-bloom` | Turbulent ink |
| Orbit Rings | `orbit-rings` | Interference waves |
| Pixel Drift | `pixel-drift` | Voxel tiles |
| Kaleidoscope | `kaleidoscope` | Mirrored spectrum |
| Rainbow Star | `rainbow-star` | Diagonal shooting star with a trail that widens to fill the screen |

## Props Reference

Use [`ThemeToggle`](components/theme-toggle.tsx) inside the app’s `next-themes` provider.

```tsx
import { ThemeToggle } from "@/components/theme-toggle"

export default function Example() {
  return <ThemeToggle variant="gravity-well" quick />
}
```

| Prop | Type | Default | Behavior |
| --- | --- | --- | --- |
| `variant` | `ThemeVariant` | Required | Selects an effect from the catalog. |
| `quick` | `boolean` | `false` | Shortens the selected effect. Glass Sweep uses its own timing. |
| `gpu` | `boolean` | `true` | Pass `gpu={false}` to switch themes immediately for WebGL effects. Copied WebGL components also accept this prop. |
| `position` | `"top" \| "left" \| "bottom" \| "right"` | Theme-dependent | Sets the starting edge for Liquid Drag, including its copied component. Defaults to left when switching to dark and right when switching to light. |

The gallery’s **GPU effects** switch can also disable WebGL animations. View Transition effects keep their animation, and Venom uses a flat reveal when WebGL shading is off.

## Local Development

| Command | Runs |
| --- | --- |
| `pnpm dev` | Local development server |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript checks |
| `pnpm build` | Production build |
| `pnpm start` | Production server after building |

The gallery lives in [`components/theme-transition.tsx`](components/theme-transition.tsx). Each transition has a matching file in [`data/resource/`](data/resource/), such as [`rainbow-star.tsx`](data/resource/rainbow-star.tsx). The gallery previews the effect from that file and copies its full source.

## Contributing

Start with [CONTRIBUTING.md](CONTRIBUTING.md) for the code map, a walkthrough for adding an effect, and the checks to run before opening a pull request. Browse [open issues](https://github.com/PhatJack/theme-toggle-collection/issues) to find something to work on.

## Credits

- [Liquid Glass UI](https://liquidglass.onemorethink.dev) provides the glass components and sweep.
- The hero stickers use [Twemoji graphics](public/afterlight-stickers/NOTICE.txt).

## License

Theme Flow’s original code is available under the [MIT License](LICENSE). See the [third-party notices](THIRD_PARTY_NOTICES.md) for vendored components and assets.
