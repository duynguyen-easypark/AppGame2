import { useEffect, useRef, useState, useCallback } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { io } from 'socket.io-client'
import { Avatar } from './components/Avatar'
import { World } from './components/World'
import { Chat } from './components/Chat'
import { PlayerCustomizer } from './components/PlayerCustomizer'
import { findPath } from './utils/pathfinding'
import {
  playClick, playMessage, playJoin, playLeave, playEmote, playConversation,
  startAmbient, stopAmbient, isAmbientPlaying,
} from './utils/sounds'

const socket = io()

export default function Game() {
  const [myId, setMyId] = useState(null)
  const [myPlayer, setMyPlayer] = useState(null)
  const [remotePlayers, setRemotePlayers] = useState({})
  const [waypoints, setWaypoints] = useState([])
  const [dialogues, setDialogues] = useState({})
  const [emotes, setEmotes] = useState({})
  const [chatMessages, setChatMessages] = useState([])
  const [ambientOn, setAmbientOn] = useState(false)

  const myPosRef = useRef([0, 0, 0])
  // Ref to avoid stale closure in playerUpdated handler
  const myIdRef = useRef(null)

  // ── Socket events ───────────────────────────────────────────────────────────
  useEffect(() => {
    socket.on('roomState', ({ players, myId: id, myPlayer: me }) => {
      myIdRef.current = id
      setMyId(id)
      setMyPlayer(me)
      const others = {}
      Object.values(players).forEach((p) => {
        if (p.id !== id) others[p.id] = p
      })
      setRemotePlayers(others)

      // Restore saved preferences from localStorage
      const savedName = localStorage.getItem('pulseSpace_name')
      const savedColor = localStorage.getItem('pulseSpace_color')
      if (savedName) socket.emit('setName', { name: savedName })
      if (savedColor) socket.emit('setColor', { color: savedColor })
    })

    socket.on('playerJoined', (player) => {
      setRemotePlayers((prev) => ({ ...prev, [player.id]: player }))
      playJoin()
    })

    socket.on('playerLeft', ({ id }) => {
      setRemotePlayers((prev) => {
        const next = { ...prev }
        delete next[id]
        return next
      })
      playLeave()
    })

    socket.on('playerMoved', ({ id, position }) => {
      setRemotePlayers((prev) => {
        if (!prev[id]) return prev
        return { ...prev, [id]: { ...prev[id], position } }
      })
    })

    socket.on('playerUpdated', ({ id, name, color }) => {
      const patch = {}
      if (name !== undefined) patch.name = name
      if (color !== undefined) patch.color = color
      if (id === myIdRef.current) {
        setMyPlayer((prev) => prev ? { ...prev, ...patch } : prev)
      } else {
        setRemotePlayers((prev) => {
          if (!prev[id]) return prev
          return { ...prev, [id]: { ...prev[id], ...patch } }
        })
      }
    })

    socket.on('startConversation', ({ speakerId, dialogue }) => {
      setDialogues((prev) => ({ ...prev, [speakerId]: dialogue }))
      playConversation()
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
      if (type) playEmote(type)
    })

    socket.on('chatMessage', (msg) => {
      setChatMessages((prev) => [...prev.slice(-59), msg])
      playMessage()
      // Show the message as a speech bubble above the sender's avatar
      if (msg.playerId) {
        setDialogues((prev) => ({ ...prev, [msg.playerId]: msg.text }))
        setTimeout(() => {
          setDialogues((prev) => {
            const next = { ...prev }
            delete next[msg.playerId]
            return next
          })
        }, 3500)
      }
    })

    return () => {
      socket.off('roomState')
      socket.off('playerJoined')
      socket.off('playerLeft')
      socket.off('playerMoved')
      socket.off('playerUpdated')
      socket.off('startConversation')
      socket.off('playerEmote')
      socket.off('chatMessage')
    }
  }, [])

  // ── Handlers ────────────────────────────────────────────────────────────────
  const handleGroundClick = useCallback((point) => {
    if (!myIdRef.current) return
    const [cx, , cz] = myPosRef.current
    const path = findPath(cx, cz, point.x, point.z)
    if (path.length === 0) return
    playClick()
    setWaypoints(path)
    const dest = path[path.length - 1]
    socket.emit('move', { position: [dest.x, 0, dest.z] })
  }, [])

  const handleAvatarClick = useCallback((targetId) => (e) => {
    e.stopPropagation()
    if (!myIdRef.current || targetId === myIdRef.current) return
    socket.emit('chat', { targetId })
  }, [])

  const handleEmote = useCallback((type) => {
    if (!myIdRef.current) return
    socket.emit('emote', { type })
  }, [])

  const handlePositionUpdate = useCallback((pos) => {
    myPosRef.current = pos
  }, [])

  const handleChatSend = useCallback((text) => {
    socket.emit('chatMessage', { text })
  }, [])

  const handleSetName = useCallback((name) => {
    socket.emit('setName', { name })
    localStorage.setItem('pulseSpace_name', name)
  }, [])

  const handleSetColor = useCallback((color) => {
    socket.emit('setColor', { color })
    localStorage.setItem('pulseSpace_color', color)
  }, [])

  const handleToggleAmbient = useCallback(() => {
    if (isAmbientPlaying()) {
      stopAmbient()
      setAmbientOn(false)
    } else {
      startAmbient()
      setAmbientOn(true)
    }
  }, [])

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      <Canvas
        shadows
        camera={{ position: [0, 15, 15], fov: 42 }}
        style={{ background: '#e8f5e9' }}
      >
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

        {myPlayer && (
          <Avatar
            key={myId}
            personality={myPlayer.personality}
            name={myPlayer.name}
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

        {Object.values(remotePlayers).map((p) => (
          <Avatar
            key={p.id}
            personality={p.personality}
            name={p.name}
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

      {/* Player customiser (name + color + music) */}
      <PlayerCustomizer
        player={myPlayer}
        onSetName={handleSetName}
        onSetColor={handleSetColor}
        ambientOn={ambientOn}
        onToggleAmbient={handleToggleAmbient}
      />

      {/* Chat box */}
      <Chat messages={chatMessages} onSend={handleChatSend} />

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

      {/* Online count */}
      <div style={styles.onlineCount}>
        👥 {Object.keys(remotePlayers).length + (myId ? 1 : 0)} online
      </div>
    </div>
  )
}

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
