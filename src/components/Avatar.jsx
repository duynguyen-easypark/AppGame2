import { useRef, useState, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, Billboard } from '@react-three/drei'
import * as THREE from 'three'

// Move speed in world units/second
const MOVE_SPEED = 3.5
// How aggressively remote avatars lerp toward server position
const REMOTE_LERP = 6

export function Avatar({
  personality,
  name,
  color,
  isLocal,
  position,        // [x, y, z] initial / remote target
  waypoints = [],  // local only – array of { x, y, z }
  emote,
  dialogue,
  onClick,
  onArrived,
  onPositionUpdate,
}) {
  const displayName = name || personality
  const groupRef = useRef()
  const bodyRef = useRef()

  // Current rendered position (mutated directly for perf)
  const posRef = useRef(new THREE.Vector3(
    position?.[0] ?? 0, 0, position?.[2] ?? 0,
  ))
  // Remote target position
  const targetRef = useRef(new THREE.Vector3(
    position?.[0] ?? 0, 0, position?.[2] ?? 0,
  ))

  const waypointIdxRef = useRef(0)
  const [dialogueText, setDialogueText] = useState(null)

  // Show dialogue bubble for 4 seconds
  useEffect(() => {
    if (!dialogue) return
    setDialogueText(dialogue)
    const t = setTimeout(() => setDialogueText(null), 4200)
    return () => clearTimeout(t)
  }, [dialogue])

  // Update remote target when server position changes
  useEffect(() => {
    if (!isLocal && position) {
      targetRef.current.set(position[0], 0, position[2])
    }
  }, [isLocal, position])

  // Reset waypoint index when a new path arrives
  useEffect(() => {
    if (isLocal) waypointIdxRef.current = 0
  }, [isLocal, waypoints])

  // ── Movement ────────────────────────────────────────────────────────────────
  useFrame((_, delta) => {
    if (!groupRef.current) return
    const pos = posRef.current

    if (isLocal && waypoints.length > 0) {
      const idx = waypointIdxRef.current
      if (idx < waypoints.length) {
        const wp = waypoints[idx]
        const target = new THREE.Vector3(wp.x, 0, wp.z)
        const dist = pos.distanceTo(target)

        if (dist < 0.12) {
          waypointIdxRef.current += 1
          if (waypointIdxRef.current >= waypoints.length) {
            onArrived?.()
          }
        } else {
          const step = Math.min(MOVE_SPEED * delta, dist)
          const dir = target.clone().sub(pos).normalize()
          pos.addScaledVector(dir, step)

          // Smooth heading (dampLookAt equivalent using lerp on rotation.y)
          const targetAngle = Math.atan2(dir.x, dir.z)
          groupRef.current.rotation.y = THREE.MathUtils.lerp(
            groupRef.current.rotation.y, targetAngle, 12 * delta,
          )
        }

        onPositionUpdate?.([pos.x, 0, pos.z])
      }
    } else if (!isLocal) {
      pos.lerp(targetRef.current, REMOTE_LERP * delta)
    }

    groupRef.current.position.set(pos.x, 0, pos.z)
  })

  // ── Emote animations on the body group ─────────────────────────────────────
  useFrame((state, delta) => {
    if (!bodyRef.current) return
    const t = state.clock.elapsedTime

    if (emote === 'dance') {
      bodyRef.current.rotation.z = Math.sin(t * 8) * 0.28
      bodyRef.current.position.y = 0.72 + Math.abs(Math.sin(t * 8)) * 0.28
    } else if (emote === 'wave') {
      bodyRef.current.rotation.z = Math.sin(t * 5) * 0.22
      bodyRef.current.position.y = 0.72
    } else if (emote === 'cheer') {
      bodyRef.current.position.y = 0.72 + Math.abs(Math.sin(t * 10)) * 0.32
      bodyRef.current.rotation.z = 0
    } else {
      // Return to neutral
      bodyRef.current.rotation.z = THREE.MathUtils.lerp(bodyRef.current.rotation.z, 0, 10 * delta)
      bodyRef.current.position.y = THREE.MathUtils.lerp(bodyRef.current.position.y, 0.72, 10 * delta)
    }
  })

  return (
    <group ref={groupRef} onClick={onClick}>
      {/* ── Bean body ─────────────────────────────────────────────────────── */}
      <group ref={bodyRef} position={[0, 0.72, 0]}>
        <mesh castShadow>
          <capsuleGeometry args={[0.28, 0.55, 4, 8]} />
          <meshLambertMaterial color={color} />
        </mesh>

        {/* Eyes */}
        <mesh position={[-0.11, 0.22, 0.26]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshBasicMaterial color="#1a1a2e" />
        </mesh>
        <mesh position={[0.11, 0.22, 0.26]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshBasicMaterial color="#1a1a2e" />
        </mesh>

        {/* Eye shine */}
        <mesh position={[-0.094, 0.234, 0.308]}>
          <sphereGeometry args={[0.02, 6, 6]} />
          <meshBasicMaterial color="white" />
        </mesh>
        <mesh position={[0.126, 0.234, 0.308]}>
          <sphereGeometry args={[0.02, 6, 6]} />
          <meshBasicMaterial color="white" />
        </mesh>
      </group>

      {/* ── Name tag (Billboard = always faces camera) ────────────────────── */}
      <Billboard position={[0, 2.1, 0]}>
        <Html center distanceFactor={8} style={{ pointerEvents: 'none', userSelect: 'none' }}>
          <div style={{ textAlign: 'center', fontFamily: 'system-ui, sans-serif', pointerEvents: 'none' }}>
            <div style={{
              fontSize: 13,
              fontWeight: 700,
              color: '#2d3436',
              textShadow: '0 1px 4px rgba(255,255,255,0.9)',
              whiteSpace: 'nowrap',
            }}>
              {displayName}
              {isLocal && (
                <span style={{ color: '#74b9ff', fontWeight: 400, marginLeft: 5 }}>(you)</span>
              )}
            </div>
            {name && name !== personality && (
              <div style={{ fontSize: 10, color: '#636e72', textShadow: '0 1px 3px rgba(255,255,255,0.8)', marginTop: 1 }}>
                {personality}
              </div>
            )}
          </div>
        </Html>
      </Billboard>

      {/* ── Dialogue speech bubble ────────────────────────────────────────── */}
      {dialogueText && (
        <Html position={[0, 2.75, 0]} center distanceFactor={6}>
          <div style={{
            background: 'white',
            border: '2.5px solid #dfe6e9',
            borderRadius: 14,
            padding: '7px 12px',
            maxWidth: 160,
            fontSize: 12,
            textAlign: 'center',
            fontFamily: 'system-ui, sans-serif',
            color: '#2d3436',
            boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
            position: 'relative',
            lineHeight: 1.4,
          }}>
            {dialogueText}
            {/* bubble tail */}
            <div style={{
              position: 'absolute',
              bottom: -10,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 0,
              height: 0,
              borderLeft: '8px solid transparent',
              borderRight: '8px solid transparent',
              borderTop: '10px solid white',
            }} />
          </div>
        </Html>
      )}
    </group>
  )
}
