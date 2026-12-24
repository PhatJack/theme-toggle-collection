# Contributing to Theme Flow

Start with an [open issue](https://github.com/PhatJack/theme-toggle-collection/issues), or describe the transition you want to add. For animation ideas, a short clip or sketch helps explain what should move and when the theme should switch.

## Fork and run locally

1. [Fork Theme Flow on GitHub](https://github.com/PhatJack/theme-toggle-collection/fork) into your own account.
2. Clone your fork. Replace `YOUR_USERNAME` with your GitHub username.
3. Create a branch in your cloned fork with `git switch -c`. Pick a name that describes your change.

With Node.js 20.9 or newer and pnpm installed, run:

```bash
git clone https://github.com/YOUR_USERNAME/theme-toggle-collection.git
cd theme-toggle-collection
git switch -c add-my-transition
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). The gallery runs without API keys.

## Find the right file

| What you want to change | Where to start |
| --- | --- |
| Transition names and variants | [`data/varitants.ts`](data/varitants.ts) |
| Switch behavior | [`components/theme-toggle.tsx`](components/theme-toggle.tsx) |
| Individual transition effects and copyable files | [`data/resource/`](data/resource/) |
| Shared Three.js preview renderer and WebGL fallback | [`lib/three-theme-motion.ts`](lib/three-theme-motion.ts) |
| Gallery cards and code dialog | [`components/theme-transition.tsx`](components/theme-transition.tsx) |
| Source files and highlighting shown in the dialog | [`lib/theme-sources.ts`](lib/theme-sources.ts) |

## Add a Three.js transition

1. Add an entry to `themeVariants` in [`data/varitants.ts`](data/varitants.ts). Give it a unique variant key, a display name, a short note, an accent color, and an unused numeric `effect` ID. The gallery picks it up automatically.
2. Add a TSX file under [`data/resource/`](data/resource/). Its filename must match the variant key exactly, for example `my-effect.tsx` for `my-effect`. Use [Prism Fold](data/resource/prism-fold.tsx) as a starting point. Export `fragmentShader` and `commitAt` for the gallery preview, and keep the file runnable on its own for **Copy code**. Set its accent and `data-theme-motion` value to match the registry.
3. Add the variant to the [README catalog](README.md#transition-catalog) and update the displayed transition count in [the hero](app/page.tsx) and [the page metadata](app/layout.tsx).

If you want credit on your transition card, add an optional `author` field to your entry. Use the name you want displayed. Leave out `github` to show your name as plain text.

```ts
author: { name: "Your display name", github: "https://github.com/YOUR_USERNAME" },
```

## Check and submit

```bash
pnpm lint
pnpm typecheck
```

For animation changes, try both light-to-dark and dark-to-light at desktop and phone widths. Check that reduced motion switches immediately. Try `quick` by passing it to the card’s `ThemeToggle` locally. With WebGL and motion enabled, run [`scripts/check-theme-motion.js`](scripts/check-theme-motion.js) in the browser console to smoke-test Gravity Well, Rainbow Star, and Glass Sweep.

Commit your changes on your branch, then push it to your fork:

```bash
git push -u origin add-my-transition
```

Open a pull request with `PhatJack/theme-toggle-collection:master` as the base and `YOUR_USERNAME:add-my-transition` as the compare branch. Describe the change, list what you checked, and attach a short recording for visual changes. Link the related issue if there is one.
