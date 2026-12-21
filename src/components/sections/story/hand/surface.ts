// Turns a distance field into a smooth triangle mesh ("surface nets").
import { BufferAttribute, BufferGeometry, Vector3 } from "three"

export type Field = (x: number, y: number, z: number) => number

export function polygonize(field: Field, min: Vector3, max: Vector3, cell: number) {
  const nx = Math.ceil((max.x - min.x) / cell) + 1
  const ny = Math.ceil((max.y - min.y) / cell) + 1
  const nz = Math.ceil((max.z - min.z) / cell) + 1
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k)
  const values = new Float32Array(nx * ny * nz)
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) values[at(i, j, k)] = field(min.x + i * cell, min.y + j * cell, min.z + k * cell)

  const positions: number[] = []
  const normals: number[] = []
  const vertexOf = new Int32Array(nx * ny * nz).fill(-1)
  const CORNERS = [0, 1].flatMap((k) => [0, 1].flatMap((j) => [0, 1].map((i) => [i, j, k])))
  const EDGES = CORNERS.flatMap((a, ai) =>
    CORNERS.map((_, bi) => [ai, bi]).filter(([, bi]) => bi > ai && CORNERS[bi].reduce((n, c, x) => n + Math.abs(c - a[x]), 0) === 1),
  )

  // One vertex in every cell the surface passes through.
  const normal = new Vector3()
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const v = CORNERS.map(([a, b, c]) => values[at(i + a, j + b, k + c)])
        const sum = [0, 0, 0]
        let crossings = 0
        for (const [a, b] of EDGES) {
          if (v[a] < 0 === v[b] < 0) continue
          const t = v[a] / (v[a] - v[b])
          for (let x = 0; x < 3; x++) sum[x] += CORNERS[a][x] + (CORNERS[b][x] - CORNERS[a][x]) * t
          crossings++
        }
        if (!crossings) continue
        let x = min.x + (i + sum[0] / crossings) * cell
        let y = min.y + (j + sum[1] / crossings) * cell
        let z = min.z + (k + sum[2] / crossings) * cell
        const e = cell * 0.5
        normal.set(
          field(x + e, y, z) - field(x - e, y, z),
          field(x, y + e, z) - field(x, y - e, z),
          field(x, y, z + e) - field(x, y, z - e),
        ).normalize()
        // Pull the vertex onto the surface itself.
        const d = field(x, y, z)
        x -= normal.x * d
        y -= normal.y * d
        z -= normal.z * d
        vertexOf[at(i, j, k)] = positions.length / 3
        positions.push(x, y, z)
        normals.push(normal.x, normal.y, normal.z)
      }

  // A quad across every grid edge that crosses the surface.
  const index: number[] = []
  const size = [nx, ny, nz]
  const step = [1, nx, nx * ny]
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const here = at(i, j, k)
        const p = [i, j, k]
        for (let axis = 0; axis < 3; axis++) {
          const u = (axis + 1) % 3
          const w = (axis + 2) % 3
          if (p[axis] >= size[axis] - 1 || p[u] === 0 || p[w] === 0) continue
          const inside = values[here] < 0
          if (inside === values[here + step[axis]] < 0) continue
          const a = vertexOf[here - step[u] - step[w]]
          const b = vertexOf[here - step[w]]
          const c = vertexOf[here]
          const d = vertexOf[here - step[u]]
          if (inside) index.push(a, b, c, a, c, d)
          else index.push(a, c, b, a, d, c)
        }
      }

  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3))
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normals), 3))
  geometry.setIndex(index)
  return geometry
}
