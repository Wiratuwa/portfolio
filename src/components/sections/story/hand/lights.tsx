/** The same warm key and blue fill as the other scenes. */
export default function Lights() {
  return (
    <>
      <ambientLight intensity={1.25} />
      <directionalLight color="#f5e6cf" intensity={2} position={[6, 10, 7]} />
      <directionalLight color="#b2c0c4" intensity={0.85} position={[-8, 4, 2]} />
    </>
  )
}
