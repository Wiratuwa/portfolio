let webgl: boolean | undefined

export function hasWebGL() {
  if (webgl === undefined) {
    try {
      webgl = Boolean(document.createElement("canvas").getContext("webgl2"))
    } catch {
      webgl = false
    }
  }
  return webgl
}
