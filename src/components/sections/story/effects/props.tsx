// The object each assistant brings along with its token.
import { Part } from "../../experience/scene-kit"
import { EMBER, Glow, SAND, STEEL } from "./kit"

const Box = ({ at, size, color, turn = 0 }: { at: number[]; size: number[]; color: string; turn?: number }) => (
  <Part position={[at[0], at[1], at[2] ?? 0]} rotation-z={turn} color={color}>
    <boxGeometry args={[size[0], size[1], size[2] ?? 0.1]} />
  </Part>
)

/** Claude. */
const Blocks = () => (
  <>
    <Box at={[-0.25, 0.2]} size={[0.28, 0.28, 0.28]} color={SAND} />
    <Box at={[0.28, 0.02]} size={[0.28, 0.28, 0.28]} color={EMBER} />
    <Box at={[-0.1, -0.3]} size={[0.28, 0.28, 0.28]} color={STEEL} />
    <Box at={[0.02, 0.11]} size={[0.42, 0.05, 0.05]} color={SAND} turn={-0.33} />
    <Box at={[0.09, -0.14]} size={[0.38, 0.05, 0.05]} color={SAND} turn={0.7} />
  </>
)

/** Gemini. */
const Frame = () => (
  <>
    <Box at={[0, 0.32]} size={[0.8, 0.1]} color={SAND} />
    <Box at={[0, -0.32]} size={[0.8, 0.1]} color={SAND} />
    <Box at={[-0.35, 0]} size={[0.1, 0.56]} color={SAND} />
    <Box at={[0.35, 0]} size={[0.1, 0.56]} color={SAND} />
    <Box at={[0, 0, -0.05]} size={[0.62, 0.56, 0.02]} color={STEEL} />
    <Part position={[-0.05, -0.1, 0.02]} color={SAND}>
      <coneGeometry args={[0.24, 0.3, 4]} />
    </Part>
    <mesh position={[0.16, 0.12, 0.02]}>
      <circleGeometry args={[0.08, 16]} />
      <Glow />
    </mesh>
  </>
)

/** GPT. */
const Shapes = () => (
  <>
    <Part position={[-0.22, 0.15, 0]} color={SAND}>
      <icosahedronGeometry args={[0.22, 0]} />
    </Part>
    <Part position={[0.24, 0.1, 0]} rotation={[0.5, 0.4, 0]} color={EMBER}>
      <torusGeometry args={[0.16, 0.06, 10, 20]} />
    </Part>
    <Part position={[0, -0.25, 0]} rotation={[0, 0, 0.3]} color={STEEL}>
      <coneGeometry args={[0.18, 0.34, 12]} />
    </Part>
  </>
)

/** DeepSeek. */
const Magnifier = () => (
  <>
    <Part position={[-0.08, 0.1, 0]} color={SAND}>
      <torusGeometry args={[0.26, 0.06, 12, 32]} />
    </Part>
    <Box at={[0.22, -0.22]} size={[0.1, 0.4]} color={EMBER} turn={0.75} />
  </>
)

/** Grok. */
const Bars = () => (
  <>
    {[0.2, 0.36, 0.56].map((h, i) => (
      <Box key={i} at={[-0.24 + i * 0.24, -0.28 + h / 2]} size={[0.17, h]} color={i === 2 ? EMBER : SAND} />
    ))}
  </>
)

/** Qwen. */
const Keyboard = () => (
  <group rotation-x={0.35}>
    <Box at={[0, 0]} size={[0.9, 0.46, 0.08]} color={STEEL} />
    {[0.12, 0, -0.12].flatMap((y, r) =>
      [-0.32, -0.16, 0, 0.16, 0.32].map((x, c) => (
        <Box key={`${r}-${c}`} at={[x, y, 0.07]} size={[0.11, 0.08, 0.05]} color={r === 1 && c === 3 ? EMBER : SAND} />
      )),
    )}
  </group>
)

/** Kimi. */
const PageStack = () => (
  <>
    {[2, 1, 0].map((i) => (
      <Box key={i} at={[i * 0.08, i * 0.08, -i * 0.06]} size={[0.44, 0.58, 0.04]} color={i === 1 ? STEEL : SAND} />
    ))}
    <Box at={[0, 0.12, 0.04]} size={[0.28, 0.04, 0.02]} color={STEEL} />
    <Box at={[0, 0, 0.04]} size={[0.28, 0.04, 0.02]} color={STEEL} />
  </>
)

/** Mistral. */
const Pencil = () => (
  <group rotation-z={-0.8}>
    <Box at={[0, 0.06]} size={[0.18, 0.56, 0.14]} color={SAND} />
    <Box at={[0, 0.39]} size={[0.18, 0.1, 0.15]} color={EMBER} />
    <Part position={[0, -0.32, 0]} rotation-z={Math.PI} color={STEEL}>
      <coneGeometry args={[0.1, 0.2, 6]} />
    </Part>
  </group>
)

const PROPS = [Blocks, Frame, Shapes, Magnifier, Bars, Keyboard, PageStack, Pencil]

/** In the order of `aiTools`. */
export default function Prop({ index }: { index: number }) {
  const Shape = PROPS[index]
  return <Shape />
}
