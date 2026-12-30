// Run in the browser console on Theme Flow or /page-curl. Gallery checks require GPU effects and motion.
;(async () => {
  const assert = (condition, message) => {
    if (!condition) throw new Error(message)
  }
  async function waitFor(condition, message) {
    const deadline = performance.now() + 8000
    while (!condition()) {
      assert(performance.now() < deadline, message)
      await new Promise(requestAnimationFrame)
    }
  }

  const root = document.documentElement
  if (location.pathname === "/page-curl") {
    const toggle = document.querySelector('button[aria-label="Turn page to switch theme"]')
    assert(toggle, "Page Curl control is missing")
    for (let direction = 0; direction < 2; direction++) {
      const wasDark = root.classList.contains("dark")
      const nextTheme = wasDark ? "light" : "dark"
      toggle.click()
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        assert(root.dataset.themeViewTransition === "page-curl", "Page Curl did not start")
        assert(document.querySelector(`[inert] [data-palette="${nextTheme}"]`), "Page Curl did not reveal the next theme")
        assert(root.classList.contains("dark") === wasDark, "Theme changed before the page turned")
      }
      await waitFor(() => root.classList.contains("dark") !== wasDark, "Page Curl did not switch the theme")
      await waitFor(() => !root.hasAttribute("data-theme-view-transition"), "Page Curl did not clean up")
    }
    console.info("Page Curl switched both themes and cleaned up.")
    return
  }
  const venomToggle = document.querySelector('button[aria-label^="Venom ·"]')
  assert(venomToggle, "Venom control is missing")
  venomToggle.scrollIntoView({ behavior: "instant", block: "center" })
  await new Promise(requestAnimationFrame)
  for (let direction = 0; direction < 2; direction++) {
    const wasDark = root.classList.contains("dark")
    venomToggle.click()
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const mask = () => document.querySelector("#theme-venom-mask path[d]")
      await waitFor(mask, "Venom mask did not start")
      const path = mask().getAttribute("d")
      await waitFor(() => mask()?.getAttribute("d") !== path, "Venom mask did not animate")
      const snapshot = wasDark ? "::view-transition-old(root)" : "::view-transition-new(root)"
      assert(getComputedStyle(root, snapshot).maskImage.includes("theme-venom-mask"), "Venom did not mask the dark theme")
      const patches = () => document.querySelector("[data-venom-patches]")?.getAttribute("d")?.match(/M/g)?.length ?? 0
      const covered = () => document.querySelector("#theme-venom-mask rect")?.getAttribute("fill") === "white"
      await waitFor(() => patches() >= 3 && !covered(), "Venom did not grab scattered patches before filling the page")
      if (!wasDark) await waitFor(covered, "Venom did not cover the full page before cleanup")
    }
    await waitFor(() => root.classList.contains("dark") !== wasDark, "Venom did not switch the theme")
    await waitFor(() => !document.querySelector("[data-venom-sheen], #theme-venom-mask, [data-theme-view-transition]"), "Venom did not clean up")
  }
  console.info("Venom switched both themes and cleaned up.")

  const gpuSwitch = document.querySelector('#intro [role="switch"]')
  assert(gpuSwitch?.getAttribute("aria-checked") === "true", "Turn on GPU effects before running the WebGL checks")
  for (const [name, selector] of [
    ["Gravity Well", 'canvas[data-theme-motion="1"]'],
    ["Crystal Void", 'canvas[data-theme-motion="3"]'],
    ["Rainbow Star", 'canvas[data-theme-motion="8"]'],
    ["Glass Sweep", "canvas[data-sweep-band]"],
    ["Glass Squeegee", "canvas[data-sweep-band]"],
    ["Liquid Drag", 'canvas[data-theme-motion="liquid-drag"]'],
  ]) {
    const wasDark = root.classList.contains("dark")
    const control = document.querySelector(`button[aria-label^="${name}"]`)
    assert(control, `${name} control is missing`)
    control.scrollIntoView({ behavior: "instant", block: "center" })
    control.click()
    const canvas = () => document.querySelector(selector)
    await waitFor(canvas, `${name} canvas did not start`)
    await waitFor(() => root.classList.contains("dark") !== wasDark, "Page theme did not switch")
    assert(canvas(), "Canvas ended before the page theme switched")
    if (name === "Liquid Drag") {
      const farEdge = wasDark ? "0.000%" : "100.000%"
      await waitFor(
        () => root.style.getPropertyValue("--liquid-drag-clip").startsWith(`polygon(${farEdge} 0.000%, ${farEdge} 100.000%,`),
        "Liquid Drag did not reveal from the default edge"
      )
    }
    await waitFor(() => !canvas(), `${name} canvas did not clean up`)
    console.info(`${name} switched the page theme and removed its canvas.`)
  }

  if (typeof document.startViewTransition === "function") {
    const flameToggle = document.querySelector('button[aria-label^="Flame On"]')
    assert(flameToggle, "Flame On control is missing")
    flameToggle.scrollIntoView({ behavior: "instant", block: "center" })
    const darkBeforeFlame = root.classList.contains("dark")
    const fire = () => document.querySelector('canvas[data-theme-motion="flame-on"]')
    const fireEdge = () => Number(root.style.getPropertyValue("--flame-on-clip").match(/100\.000% (-?\d+\.\d+)px/)?.[1])
    flameToggle.click()
    await waitFor(() => fire() && fireEdge() > innerHeight / 2, "Flame On did not ignite near the bottom")
    await waitFor(() => fire() && fireEdge() < innerHeight / 4, "Flame On did not climb toward the top")
    await waitFor(() => !fire() && !root.hasAttribute("data-theme-view-transition"), "Flame On did not clean up")
    assert(root.classList.contains("dark") !== darkBeforeFlame, "Flame On did not switch the page theme")

    const control = document.querySelector('button[aria-label^="Liquid Flood"]')
    assert(control, "Liquid Flood control is missing")
    control.scrollIntoView({ behavior: "instant", block: "center" })
    const isFlooding = () => root.dataset.themeViewTransition === "liquid-flood"
    const reveal = () => document.getAnimations().find(
      (animation) => animation.effect?.pseudoElement === "::view-transition-new(root)" &&
        animation.effect.getKeyframes().some((frame) => frame.clipPath?.startsWith("polygon("))
    )
    for (let direction = 0; direction < 2; direction++) {
      const wasDark = root.classList.contains("dark")
      control.click()
      await waitFor(isFlooding, "Liquid Flood did not start")
      await waitFor(reveal, "Liquid Flood did not animate the new snapshot")
      await waitFor(() => root.classList.contains("dark") !== wasDark, "Page theme did not switch")
      assert(isFlooding(), "Liquid Flood ended before the page theme switched")
      await waitFor(() => !isFlooding(), "Liquid Flood did not clean up")
    }
    console.info("Liquid Flood revealed both page themes and cleaned up.")

    const blackHole = document.querySelector('button[aria-label^="Black Hole"]')
    assert(blackHole, "Black Hole control is missing")
    blackHole.scrollIntoView({ behavior: "instant", block: "center" })
    const wasDark = root.classList.contains("dark")
    blackHole.click()
    const core = () => document.querySelector("[data-black-hole-core]")
    await waitFor(core, "Black Hole core did not appear")
    const bounds = core().getBoundingClientRect()
    assert(Math.abs(bounds.left + bounds.width / 2 - document.documentElement.clientWidth / 2) < 1, "Black Hole is off-center horizontally")
    assert(Math.abs(bounds.top + bounds.height / 2 - innerHeight / 2) < 1, "Black Hole is off-center vertically")
    await waitFor(() => document.getAnimations().some(
      (animation) => animation.animationName === "theme-black-hole-pull" &&
        animation.effect?.pseudoElement === "::view-transition-old(root)"
    ), "Black Hole did not pull the old page into the center")
    assert(root.classList.contains("dark") !== wasDark, "Black Hole did not switch the page theme")
    await waitFor(() => !core() && !root.hasAttribute("data-theme-view-transition"), "Black Hole did not clean up")
    console.info("Black Hole pulled the old snapshot into the viewport center and cleaned up.")

    for (const [name, id, effect] of [
      ["Glass Shutter", "glass-shutter", "shutter-pass"],
      ["Stage Curtain", "stage-curtain", "stage-spotlight-sweep"],
      ["Domino", "domino", "theme-domino-down"],
    ]) {
      const toggle = document.querySelector(`button[aria-label^="${name}"]`)
      assert(toggle, `${name} control is missing`)
      toggle.scrollIntoView({ behavior: "instant", block: "center" })
      const wasDark = root.classList.contains("dark")
      toggle.click()
      await waitFor(() => root.dataset.themeViewTransition === id, `${name} did not start`)
      await waitFor(() => document.getAnimations().some((animation) => animation.animationName === effect), `${name} did not animate`)
      await waitFor(() => root.classList.contains("dark") !== wasDark, `${name} did not switch the page theme`)
      if (id === "domino") {
        assert(getComputedStyle(root, "::view-transition-old(root)").display === "none", "Domino showed the old page outside the flipping blocks")
      }
      await waitFor(() => !root.hasAttribute("data-theme-view-transition"), `${name} did not clean up`)
    }
  }
})()
