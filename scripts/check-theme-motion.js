// Run in the browser console on Theme Flow with WebGL and motion enabled.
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
  for (const [name, selector] of [
    ["Gravity Well", 'canvas[data-theme-motion="1"]'],
    ["Rainbow Star", 'canvas[data-theme-motion="8"]'],
    ["Glass Sweep", "canvas[data-sweep-band]"],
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
    await waitFor(() => !canvas(), `${name} canvas did not clean up`)
    console.info(`${name} switched the page theme and removed its canvas.`)
  }
})()
