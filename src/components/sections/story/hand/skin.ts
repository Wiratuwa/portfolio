// The one material of the hand: the main colour, with the second colour caught on its edges.
import { Color, MeshLambertMaterial, Vector2 } from "three"

import { EMBER, SAND } from "../../experience/palette"

export const MAIN = SAND
export const SUB = EMBER

/** `blush` warms the surface from that height down, towards the wrist. */
export function skinMaterial(blush?: [from: number, to: number]) {
  const material = new MeshLambertMaterial({ color: MAIN })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.rim = { value: new Color(SUB) }
    shader.uniforms.blush = { value: new Vector2(...(blush ?? [-100, -101])) }
    // `position` is the shape as built, so the colour stays put while the hand bends.
    shader.vertexShader = `varying float vHeight;\n${shader.vertexShader}`.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvHeight = position.y;",
    )
    shader.fragmentShader = `uniform vec3 rim;\nuniform vec2 blush;\nvarying float vHeight;\n${shader.fragmentShader}`
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, rim, (1.0 - smoothstep(blush.y, blush.x, vHeight)) * 0.8);",
      )
      .replace(
        "#include <opaque_fragment>",
        // The camera is orthographic, so a normal's z says how edge-on the surface is.
        "outgoingLight = mix(outgoingLight, rim, pow(1.0 - abs(normal.z), 2.0) * 0.8);\n#include <opaque_fragment>",
      )
  }
  // Both versions share one shader; the heights are uniforms.
  material.customProgramCacheKey = () => "hand-skin"
  return material
}
