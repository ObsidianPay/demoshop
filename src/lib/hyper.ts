/* eslint-disable @typescript-eslint/no-explicit-any */
// Loads Obsidian Pay's web SDK (HyperLoader.js) once and returns window.Hyper.

declare global {
  interface Window {
    Hyper?: any
  }
}

let loading: Promise<any> | null = null

export function loadHyper(sdkUrl: string): Promise<any> {
  if (window.Hyper) return Promise.resolve(window.Hyper)
  if (loading) return loading
  loading = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `${sdkUrl.replace(/\/$/, '')}/HyperLoader.js`
    script.async = true
    script.onload = () => (window.Hyper ? resolve(window.Hyper) : reject(new Error('The payment form failed to start.')))
    script.onerror = () => {
      loading = null
      script.remove()
      reject(new Error("The payment form couldn't be loaded."))
    }
    document.head.appendChild(script)
  })
  return loading
}
