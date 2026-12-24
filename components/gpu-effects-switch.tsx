"use client"

import { useSyncExternalStore } from "react"

import { Switch } from "@/components/liquid-glass/controls/Switch"

const preferenceKey = "theme-flow-gpu-effects"
let sessionPreference: boolean | undefined

export function areGpuEffectsEnabled() {
  if (sessionPreference !== undefined) return sessionPreference
  try {
    return window.localStorage.getItem(preferenceKey) !== "off"
  } catch {
    return true
  }
}

function setGpuEffectsEnabled(enabled: boolean) {
  try {
    window.localStorage.setItem(preferenceKey, enabled ? "on" : "off")
    sessionPreference = undefined
  } catch {
    sessionPreference = enabled
  }
  window.dispatchEvent(new Event(preferenceKey))
}

function subscribe(listener: () => void) {
  window.addEventListener(preferenceKey, listener)
  window.addEventListener("storage", listener)
  return () => {
    window.removeEventListener(preferenceKey, listener)
    window.removeEventListener("storage", listener)
  }
}

export function GpuEffectsSwitch() {
  const checked = useSyncExternalStore(subscribe, areGpuEffectsEnabled, () => true)

  return <Switch label="GPU effects" size="sm" checked={checked} onChange={setGpuEffectsEnabled} />
}
