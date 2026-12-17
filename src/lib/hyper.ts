/* eslint-disable @typescript-eslint/no-explicit-any */
// Loads the Hyperswitch Unified Checkout SDK (HyperLoader.js) from the
// configured SDK origin and returns window.Hyper. See docs/integration.md.

declare global {
  interface Window {
    Hyper?: any
  }
}

let inflight: Promise<any> | null = null

export function loadHyper(sdkUrl: string): Promise<any> {
  if (window.Hyper) return Promise.resolve(window.Hyper)
  if (inflight) return inflight
  inflight = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `${sdkUrl.replace(/\/$/, '')}/HyperLoader.js`
    script.async = true
    script.onload = () => {
      if (window.Hyper) resolve(window.Hyper)
      else reject(new Error(`HyperLoader.js loaded from ${sdkUrl} but window.Hyper is undefined`))
    }
    script.onerror = () => reject(new Error(`Could not load HyperLoader.js from ${sdkUrl}`))
    document.head.appendChild(script)
  })
  return inflight
}
