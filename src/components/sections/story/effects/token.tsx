// The hexagonal token. The icon itself is flat HTML laid on its face, so it is never
// extruded, warped or recoloured.
import { EMBER, Glow, INK, Mat, STEEL } from "./kit"

export default function Token() {
  return (
    <>
      <mesh rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.43, 0.43, 0.1, 6]} />
        <Glow color={EMBER} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position-z={0.03}>
        <cylinderGeometry args={[0.38, 0.38, 0.12, 6]} />
        <Mat color={STEEL} />
      </mesh>
      <mesh position-z={0.1}>
        <circleGeometry args={[0.31, 6, Math.PI / 2]} />
        <Glow color={INK} />
      </mesh>
    </>
  )
}
