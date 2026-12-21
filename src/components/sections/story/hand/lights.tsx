/** The same warm key and blue fill as the other scenes. */
export default function Lights() {
  return (
    <>
      <ambientLight intensity={1.25} />
      <directionalLight color="#eef6fb" intensity={2} position={[6, 10, 7]} />
      <directionalLight color="#a5f2f3" intensity={0.7} position={[-8, 4, 2]} />
    </>
  )
}
