import { useEffect, useRef, useState, useCallback } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { io } from 'socket.io-client'
import { Avatar } from './components/Avatar'
import { World } from './components/World'
import { findPath } from './utils/pathfinding'

// Connects via Vite proxy in dev (no port mismatch), same-origin in prod
const socket = io()

export default function Game() {
  const [myId, setMyId] = useState(null)
  const [myPlayer, setMyPlayer] = useState(null)
  const [remotePlayers, setRemotePlayers] = useState({})
  const [waypoints, setWaypoints] = useState([])
  const [dialogues, setDialogues] = useState({})  // { [playerId]: text }
  const [emotes, setEmotes] = useState({})         // { [playerId]: type }

  // Tracks current world position of local avatar (updated each frame via callback)
  const myPosRef = useRef([0, 0, 0])

  // ── Socket events ───────────────────────────────────────────────────────────
  useEffect(() => {
    socket.on('roomState', ({ players, myId: id, myPlayer: me }) => {
      setMyId(id)
      setMyPlayer(me)
      // Populate remote players (everyone already in room)
      const others = {}
      Object.values(players).forEach((p) => {
        if (p.id !== id) others[p.id] = p
      })
      setRemotePlayers(others)
    })

    socket.on('playerJoined', (player) => {
      setRemotePlayers((prev) => ({ ...prev, [player.id]: player }))
    })

    socket.on('playerLeft', ({ id }) => {
      setRemotePlayers((prev) => {
        const next = { ...prev }
        delete next[id]
        return next
      })
    })

    socket.on('playerMoved', ({ id, position }) => {
      setRemotePlayers((prev) => {
        if (!prev[id]) return prev
        return { ...prev, [id]: { ...prev[id], position } }
      })
    })

    socket.on('startConversation', ({ speakerId, dialogue }) => {
      setDialogues((prev) => ({ ...prev, [speakerId]: dialogue }))
      setTimeout(() => {
        setDialogues((prev) => {
          const next = { ...prev }
          delete next[speakerId]
          return next
        })
      }, 4500)
    })

    socket.on('playerEmote', ({ id, type }) => {
      setEmotes((prev) => ({ ...prev, [id]: type }))
    })

    return () => {
      socket.off('roomState')
      socket.off('playerJoined')
      socket.off('playerLeft')
      socket.off('playerMoved')
      socket.off('startConversation')
      socket.off('playerEmote')
    }
  }, [])

  // ── Handlers ────────────────────────────────────────────────────────────────
  const handleGroundClick = useCallback((point) => {
    if (!myId) return
    const [cx, , cz] = myPosRef.current
    const path = findPath(cx, cz, point.x, point.z)
    if (path.length === 0) return
    setWaypoints(path)
    // Emit destination so remote clients start lerping immediately
    const dest = path[path.length - 1]
    socket.emit('move', { position: [dest.x, 0, dest.z] })
  }, [myId])

  const handleAvatarClick = useCallback((targetId) => (e) => {
    e.stopPropagation()
    if (!myId || targetId === myId) return
    socket.emit('chat', { targetId })
  }, [myId])

  const handleEmote = useCallback((type) => {
    if (!myId) return
    socket.emit('emote', { type })
  }, [myId])

  const handlePositionUpdate = useCallback((pos) => {
    myPosRef.current = pos
  }, [])

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      <Canvas
        shadows
        camera={{ position: [0, 15, 15], fov: 42 }}
        style={{ background: '#e8f5e9' }}
      >
        {/* Lighting – soft "cozy" setup */}
        <ambientLight intensity={0.65} color="#fff8e1" />
        <directionalLight
          position={[10, 18, 10]}
          intensity={0.75}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-near={0.5}
          shadow-camera-far={60}
          shadow-camera-left={-12}
          shadow-camera-right={12}
          shadow-camera-top={12}
          shadow-camera-bottom={-12}
        />
        <fog attach="fog" args={['#c8e6c9', 28, 48]} />

        <World onGroundClick={handleGroundClick} />

        {/* Local player */}
        {myPlayer && (
          <Avatar
            key={myId}
            personality={myPlayer.personality}
            color={myPlayer.color}
            isLocal
            position={myPlayer.position}
            waypoints={waypoints}
            emote={emotes[myId]}
            dialogue={dialogues[myId]}
            onPositionUpdate={handlePositionUpdate}
            onArrived={() => setWaypoints([])}
          />
        )}

        {/* Remote players */}
        {Object.values(remotePlayers).map((p) => (
          <Avatar
            key={p.id}
            personality={p.personality}
            color={p.color}
            isLocal={false}
            position={p.position}
            emote={emotes[p.id]}
            dialogue={dialogues[p.id]}
            onClick={handleAvatarClick(p.id)}
          />
        ))}

        <OrbitControls
          minPolarAngle={Math.PI / 8}
          maxPolarAngle={Math.PI / 2.4}
          minDistance={8}
          maxDistance={28}
          enablePan={false}
          target={[0, 0, 0]}
        />
      </Canvas>

      {/* ── HUD ─────────────────────────────────────────────────────────────── */}

      {/* Emote bar */}
      <div style={styles.emoteBar}>
        {[['👋', 'wave', 'Wave'], ['💃', 'dance', 'Dance'], ['🎉', 'cheer', 'Cheer']].map(([icon, type, label]) => (
          <button
            key={type}
            title={label}
            onClick={() => handleEmote(type)}
            style={styles.emoteBtn}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#f0f0f0')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          >
            <span style={{ fontSize: 22 }}>{icon}</span>
            <span style={{ fontSize: 11, color: '#636e72' }}>{label}</span>
          </button>
        ))}
      </div>

      {/* Identity card */}
      {myPlayer && (
        <div style={styles.card}>
          <div style={{ fontWeight: 700, color: myPlayer.color, fontSize: 14 }}>
            ● {myPlayer.personality}
          </div>
          <div style={{ color: '#636e72', fontSize: 11, marginTop: 3 }}>
            Click ground to move · Click bean to chat
          </div>
        </div>
      )}

      {/* Online count */}
      <div style={styles.onlineCount}>
        👥 {Object.keys(remotePlayers).length + (myId ? 1 : 0)} online
      </div>
    </div>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const glassBase = {
  background: 'rgba(255,255,255,0.82)',
  backdropFilter: 'blur(10px)',
  borderRadius: 14,
  boxShadow: '0 2px 16px rgba(0,0,0,0.08)',
  fontFamily: 'system-ui, -apple-system, sans-serif',
}

const styles = {
  emoteBar: {
    ...glassBase,
    position: 'absolute',
    bottom: 22,
    left: '50%',
    transform: 'translateX(-50%)',
    display: 'flex',
    gap: 4,
    padding: '8px 14px',
  },
  emoteBtn: {
    background: 'transparent',
    border: '1.5px solid #e0e0e0',
    borderRadius: 10,
    padding: '5px 14px',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 2,
    transition: 'background 0.12s',
  },
  card: {
    ...glassBase,
    position: 'absolute',
    top: 16,
    left: 16,
    padding: '10px 15px',
  },
  onlineCount: {
    ...glassBase,
    position: 'absolute',
    top: 16,
    right: 16,
    padding: '10px 15px',
    fontSize: 13,
    color: '#636e72',
  },
}
