// World.jsx – static 3D environment
// Decorative meshes are placed at obstacle zone centres to match the NavMesh.
// Zone 1 (rocks):      cols 6-9,  rows 6-9  → world centre ≈ (-2, -2)
// Zone 2 (trees):      cols 11-14, rows 11-14 → world centre ≈ ( 3,  3)
// Zone 3 (mushrooms):  cols 4-7,  rows 12-15 → world centre ≈ (-4,  4)

export function World({ onGroundClick }) {
  return (
    <group>
      {/* ── Ground ─────────────────────────────────────────────────────────── */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
        onClick={(e) => { e.stopPropagation(); onGroundClick(e.point) }}
      >
        <planeGeometry args={[20, 20]} />
        <meshLambertMaterial color="#c8e6c9" />
      </mesh>

      {/* Outer border (slightly lower so ground sits on top) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <planeGeometry args={[24, 24]} />
        <meshLambertMaterial color="#a5d6a7" />
      </mesh>

      {/* ── Zone 1 – rocks at (-2, 0, -2) ──────────────────────────────────── */}
      <group position={[-2, 0, -2]}>
        <mesh position={[-0.6, 0.25, 0.1]} castShadow receiveShadow>
          <boxGeometry args={[0.9, 0.5, 0.8]} />
          <meshLambertMaterial color="#90a4ae" />
        </mesh>
        <mesh position={[0.4, 0.18, -0.3]} castShadow receiveShadow>
          <boxGeometry args={[0.7, 0.36, 0.65]} />
          <meshLambertMaterial color="#b0bec5" />
        </mesh>
        <mesh position={[-0.1, 0.32, -0.5]} castShadow receiveShadow>
          <boxGeometry args={[1.1, 0.64, 0.9]} />
          <meshLambertMaterial color="#78909c" />
        </mesh>
        <mesh position={[0.5, 0.15, 0.5]} castShadow receiveShadow>
          <boxGeometry args={[0.5, 0.3, 0.5]} />
          <meshLambertMaterial color="#9e9e9e" />
        </mesh>
      </group>

      {/* ── Zone 2 – trees at (3, 0, 3) ─────────────────────────────────────── */}
      {[
        { pos: [2.5, 0, 2.5], h: 1.8, r: 0.9, tc: '#4caf50', rc: '#4caf50', bc: '#8d6e63' },
        { pos: [4.0, 0, 3.5], h: 1.5, r: 0.75, tc: '#43a047', rc: '#43a047', bc: '#795548' },
        { pos: [3.2, 0, 4.6], h: 1.4, r: 0.7,  tc: '#388e3c', rc: '#388e3c', bc: '#6d4c41' },
      ].map(({ pos, h, r, tc, rc, bc }, i) => (
        <group key={i} position={pos}>
          {/* trunk */}
          <mesh position={[0, h * 0.28, 0]} castShadow>
            <cylinderGeometry args={[0.15, 0.2, h * 0.55, 6]} />
            <meshLambertMaterial color={bc} />
          </mesh>
          {/* lower foliage */}
          <mesh position={[0, h * 0.7, 0]} castShadow>
            <coneGeometry args={[r * 1.15, h * 0.65, 6]} />
            <meshLambertMaterial color={rc} />
          </mesh>
          {/* upper foliage */}
          <mesh position={[0, h * 1.05, 0]} castShadow>
            <coneGeometry args={[r * 0.85, h * 0.6, 6]} />
            <meshLambertMaterial color={tc} />
          </mesh>
        </group>
      ))}

      {/* ── Zone 3 – mushroom patch at (-4, 0, 4) ───────────────────────────── */}
      {[
        { o: [-0.4, 0, 0.2], cap: '#ff8a80' },
        { o: [0.4, 0, -0.1], cap: '#ea80fc' },
        { o: [0.0, 0, -0.5], cap: '#82b1ff' },
        { o: [-0.5, 0, -0.4], cap: '#ccff90' },
        { o: [0.2, 0, 0.55], cap: '#ffff8d' },
      ].map(({ o, cap }, i) => (
        <group key={i} position={[-4 + o[0], o[1], 4 + o[2]]}>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.06, 0.07, 0.4, 6]} />
            <meshLambertMaterial color="#f5f5f5" />
          </mesh>
          <mesh position={[0, 0.46, 0]}>
            <sphereGeometry args={[0.19, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshLambertMaterial color={cap} />
          </mesh>
        </group>
      ))}

      {/* ── Campfire / social centre at (-1, 0, -4.5) ───────────────────────── */}
      <group position={[-1, 0, -4.5]}>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2
          return (
            <mesh key={i} position={[Math.cos(a) * 0.55, 0.1, Math.sin(a) * 0.55]}>
              <boxGeometry args={[0.28, 0.22, 0.22]} />
              <meshLambertMaterial color="#78909c" />
            </mesh>
          )
        })}
        {/* crossed logs */}
        <mesh position={[0, 0.09, 0]} rotation={[0, Math.PI / 4, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.07, 0.85, 6]} />
          <meshLambertMaterial color="#6d4c41" />
        </mesh>
        <mesh position={[0, 0.09, 0]} rotation={[0, -Math.PI / 4, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.07, 0.85, 6]} />
          <meshLambertMaterial color="#795548" />
        </mesh>
        {/* flame */}
        <mesh position={[0, 0.32, 0]}>
          <coneGeometry args={[0.13, 0.38, 6]} />
          <meshBasicMaterial color="#ff7043" transparent opacity={0.85} />
        </mesh>
        <mesh position={[0, 0.22, 0]}>
          <coneGeometry args={[0.08, 0.26, 6]} />
          <meshBasicMaterial color="#ffeb3b" transparent opacity={0.9} />
        </mesh>
      </group>

      {/* ── Scattered flowers ────────────────────────────────────────────────── */}
      {[
        [-5, 0], [4, -3], [-1, 4.5], [3, -4], [5, 2],
        [0, -5], [-4, -1], [2, 2.5], [-3, 3.5], [4.5, 0],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.08, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.14, 6]} />
          <meshBasicMaterial color={['#f48fb1', '#ce93d8', '#90caf9', '#a5d6a7', '#fff59d'][i % 5]} />
        </mesh>
      ))}
    </group>
  )
}
