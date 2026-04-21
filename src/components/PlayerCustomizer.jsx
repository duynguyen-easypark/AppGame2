import { useState } from 'react'

const PALETTE = [
  '#FFB3BA', '#FF9AA2', '#FFDFBA', '#FFDAC1',
  '#FFFFBA', '#E2F0CB', '#BAFFC9', '#B5EAD7',
  '#BAE1FF', '#C7CEEA', '#E8BAFF', '#F0E6FF',
  '#FFB3E6', '#FF99CC', '#C9FFE5', '#FFF0BA',
]

export function PlayerCustomizer({ player, onSetName, onSetColor, ambientOn, onToggleAmbient }) {
  const [editing, setEditing] = useState(false)
  const [nameInput, setNameInput] = useState('')

  const startEdit = () => {
    setNameInput(player?.name || player?.personality || '')
    setEditing(true)
  }

  const confirmName = () => {
    const n = nameInput.trim()
    if (n) onSetName(n)
    setEditing(false)
  }

  const handleKeyDown = (e) => {
    e.stopPropagation()
    if (e.key === 'Enter') confirmName()
    if (e.key === 'Escape') setEditing(false)
  }

  if (!player) return null

  const displayName = player.name || player.personality

  return (
    <div style={s.wrapper}>
      {/* ── Name row ── */}
      <div style={s.nameRow}>
        <span style={{ color: player.color, fontSize: 16, lineHeight: 1, flexShrink: 0 }}>●</span>

        {editing ? (
          <>
            <input
              autoFocus
              value={nameInput}
              maxLength={24}
              onChange={(e) => setNameInput(e.target.value)}
              onKeyDown={handleKeyDown}
              onClick={(e) => e.stopPropagation()}
              style={s.nameInput}
              placeholder="Your name…"
            />
            {/* Explicit save button */}
            <button style={s.saveBtn} onClick={confirmName} title="Save name">
              ✓
            </button>
            <button style={s.cancelBtn} onClick={() => setEditing(false)} title="Cancel">
              ✕
            </button>
          </>
        ) : (
          <button style={s.nameBtn} onClick={startEdit} title="Click to rename">
            <span style={s.nameText}>{displayName}</span>
            <span style={s.editIcon}>✏️</span>
          </button>
        )}
      </div>

      {/* Personality subtitle */}
      <div style={s.personality}>{player.personality}</div>

      {/* ── Color palette ── */}
      <div style={s.paletteLabel}>Color</div>
      <div style={s.palette}>
        {PALETTE.map((c) => (
          <button
            key={c}
            onClick={() => onSetColor(c)}
            title={c}
            style={{
              ...s.swatch,
              background: c,
              boxShadow: c === player.color
                ? '0 0 0 2px white, 0 0 0 3.5px #2d3436'
                : '0 1px 3px rgba(0,0,0,0.15)',
              transform: c === player.color ? 'scale(1.2)' : 'scale(1)',
            }}
          />
        ))}
      </div>

      {/* ── Background music toggle ── */}
      <button
        style={{ ...s.soundBtn, background: ambientOn ? '#74b9ff22' : 'transparent' }}
        onClick={onToggleAmbient}
        onMouseEnter={(e) => (e.currentTarget.style.background = '#f0f4ff')}
        onMouseLeave={(e) => (e.currentTarget.style.background = ambientOn ? '#74b9ff22' : 'transparent')}
      >
        <span>{ambientOn ? '🔊' : '🔇'}</span>
        <span style={{ fontSize: 11 }}>{ambientOn ? 'Music on' : 'Music off'}</span>
      </button>

      <div style={s.hint}>Click ground to move · Click bean to chat</div>
    </div>
  )
}

const s = {
  wrapper: {
    position: 'absolute',
    top: 16,
    left: 16,
    width: 224,
    background: 'rgba(255,255,255,0.9)',
    backdropFilter: 'blur(12px)',
    borderRadius: 14,
    boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
    padding: '12px 14px',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  nameRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  nameBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    padding: 0,
    flex: 1,
    minWidth: 0,
  },
  nameText: {
    fontSize: 14,
    fontWeight: 700,
    color: '#2d3436',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  editIcon: { fontSize: 11, opacity: 0.45 },
  nameInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: 700,
    border: '1.5px solid #74b9ff',
    borderRadius: 6,
    padding: '3px 7px',
    outline: 'none',
    fontFamily: 'inherit',
    color: '#2d3436',
    minWidth: 0,
  },
  saveBtn: {
    background: '#74b9ff',
    color: 'white',
    border: 'none',
    borderRadius: 6,
    width: 26,
    height: 26,
    cursor: 'pointer',
    fontSize: 13,
    fontWeight: 700,
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
  },
  cancelBtn: {
    background: '#dfe6e9',
    color: '#636e72',
    border: 'none',
    borderRadius: 6,
    width: 26,
    height: 26,
    cursor: 'pointer',
    fontSize: 12,
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
  },
  personality: {
    fontSize: 11,
    color: '#b2bec3',
    marginLeft: 22,
    marginTop: -4,
  },
  paletteLabel: {
    fontSize: 11,
    fontWeight: 600,
    color: '#636e72',
    marginBottom: -2,
  },
  palette: {
    display: 'grid',
    gridTemplateColumns: 'repeat(8, 1fr)',
    gap: 5,
  },
  swatch: {
    width: 18,
    height: 18,
    borderRadius: '50%',
    border: 'none',
    cursor: 'pointer',
    padding: 0,
    transition: 'transform 0.12s, box-shadow 0.12s',
  },
  soundBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    border: '1.5px solid #e0e0e0',
    borderRadius: 8,
    padding: '5px 10px',
    cursor: 'pointer',
    fontSize: 14,
    fontFamily: 'inherit',
    color: '#2d3436',
    transition: 'background 0.12s',
    marginTop: 2,
  },
  hint: {
    fontSize: 10,
    color: '#b2bec3',
    marginTop: 2,
  },
}
