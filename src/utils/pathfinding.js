import PF from 'pathfinding'

// ─── Grid configuration ───────────────────────────────────────────────────────
// World space: -10 to +10 on X and Z  (20 units total)
// Grid: 20×20 cells, each cell = 1 world unit
const GRID_SIZE = 20

// Obstacle zones: [colMin, rowMin, colMax, rowMax]
// These match the decorative meshes in World.jsx
export const OBSTACLE_ZONES = [
  [6, 6, 9, 9],    // rocks cluster  (world: -3.5→-0.5, -3.5→-0.5)
  [11, 11, 14, 14], // trees patch    (world:  1.5→ 4.5,  1.5→ 4.5)
  [4, 12, 7, 15],  // mushroom patch (world: -5.5→-2.5,  2.5→ 5.5)
]

// ─── Coordinate helpers ───────────────────────────────────────────────────────
export function worldToGrid(worldX, worldZ) {
  const col = Math.floor(worldX + GRID_SIZE / 2)
  const row = Math.floor(worldZ + GRID_SIZE / 2)
  return [
    Math.max(0, Math.min(GRID_SIZE - 1, col)),
    Math.max(0, Math.min(GRID_SIZE - 1, row)),
  ]
}

export function gridToWorld(col, row) {
  return [col - GRID_SIZE / 2 + 0.5, 0, row - GRID_SIZE / 2 + 0.5]
}

// ─── Grid construction ────────────────────────────────────────────────────────
function buildBaseGrid() {
  const grid = new PF.Grid(GRID_SIZE, GRID_SIZE)
  for (const [c1, r1, c2, r2] of OBSTACLE_ZONES) {
    for (let c = c1; c <= c2; c++) {
      for (let r = r1; r <= r2; r++) {
        grid.setWalkableAt(c, r, false)
      }
    }
  }
  return grid
}

const baseGrid = buildBaseGrid()
const finder = new PF.AStarFinder()

// ─── Public API ───────────────────────────────────────────────────────────────
/**
 * Find a walkable path between two world-space positions.
 * Returns an array of { x, y, z } waypoints.
 */
export function findPath(x1, z1, x2, z2) {
  const [sc, sr] = worldToGrid(x1, z1)
  let [ec, er] = worldToGrid(x2, z2)

  const grid = baseGrid.clone()

  // If target cell is unwalkable, spiral outward to find nearest walkable cell
  if (!grid.isWalkableAt(ec, er)) {
    let found = false
    outer: for (let d = 1; d < 6; d++) {
      for (let dc = -d; dc <= d; dc++) {
        for (let dr = -d; dr <= d; dr++) {
          const nc = ec + dc
          const nr = er + dr
          if (nc >= 0 && nc < GRID_SIZE && nr >= 0 && nr < GRID_SIZE && grid.isWalkableAt(nc, nr)) {
            ec = nc
            er = nr
            found = true
            break outer
          }
        }
      }
    }
    if (!found) return []
  }

  const raw = finder.findPath(sc, sr, ec, er, grid)
  if (raw.length === 0) return []

  return raw.map(([c, r]) => {
    const [wx, wy, wz] = gridToWorld(c, r)
    return { x: wx, y: wy, z: wz }
  })
}
