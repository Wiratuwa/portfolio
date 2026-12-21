/** The same warm key and blue fill as the other scenes. */
export default function Lights() {
  return (
    <>
      <ambientLight intensity={1.25} />
      <directionalLight color="#ffe2c4" intensity={2} position={[6, 10, 7]} />
      <directionalLight color="#8fa8d8" intensity={0.8} position={[-8, 4, 2]} />
    </>
  )
}
