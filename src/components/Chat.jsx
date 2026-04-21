import { useEffect, useRef, useState } from 'react'

const MAX_MESSAGES = 60

export function Chat({ messages, onSend }) {
  const [input, setInput] = useState('')
  const [collapsed, setCollapsed] = useState(false)
  const bottomRef = useRef(null)

  // Auto-scroll to latest message
  useEffect(() => {
    if (!collapsed) bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, collapsed])

  const send = () => {
    const text = input.trim()
    if (!text) return
    onSend(text)
    setInput('')
  }

  return (
    <div style={styles.wrapper}>
      {/* Header / toggle */}
      <button style={styles.header} onClick={() => setCollapsed((c) => !c)}>
        <span>💬 Chat</span>
        <span style={{ fontSize: 11, color: '#b2bec3' }}>
          {collapsed ? '▲ open' : '▼ hide'}
        </span>
      </button>

      {!collapsed && (
        <>
          {/* Message list */}
          <div style={styles.list}>
            {messages.length === 0 && (
              <div style={styles.empty}>No messages yet — say hi! 👋</div>
            )}
            {messages.map((m) => (
              <div key={m.id} style={styles.row}>
                <span style={{ ...styles.name, color: m.color }}>{m.name}</span>
                <span style={styles.text}>{m.text}</span>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {/* Input row */}
          <div style={styles.inputRow}>
            <input
              style={styles.input}
              value={input}
              placeholder="Type a message…"
              maxLength={200}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') send()
                e.stopPropagation() // prevent canvas from catching keys
              }}
              onClick={(e) => e.stopPropagation()}
            />
            <button style={styles.sendBtn} onClick={send}>
              ➤
            </button>
          </div>
        </>
      )}
    </div>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = {
  wrapper: {
    position: 'absolute',
    bottom: 90,
    left: 16,
    width: 280,
    background: 'rgba(255,255,255,0.88)',
    backdropFilter: 'blur(12px)',
    borderRadius: 14,
    boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
    overflow: 'hidden',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '8px 12px',
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    fontSize: 13,
    fontWeight: 700,
    color: '#2d3436',
    borderBottom: '1px solid rgba(0,0,0,0.07)',
  },
  list: {
    maxHeight: 200,
    overflowY: 'auto',
    padding: '8px 10px',
    display: 'flex',
    flexDirection: 'column',
    gap: 5,
  },
  empty: {
    fontSize: 12,
    color: '#b2bec3',
    textAlign: 'center',
    padding: '12px 0',
  },
  row: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 4,
    fontSize: 12,
    lineHeight: 1.4,
  },
  name: {
    fontWeight: 700,
    flexShrink: 0,
  },
  text: {
    color: '#2d3436',
    wordBreak: 'break-word',
  },
  inputRow: {
    display: 'flex',
    gap: 6,
    padding: '8px 10px',
    borderTop: '1px solid rgba(0,0,0,0.07)',
  },
  input: {
    flex: 1,
    border: '1.5px solid #dfe6e9',
    borderRadius: 8,
    padding: '5px 9px',
    fontSize: 12,
    outline: 'none',
    fontFamily: 'inherit',
    background: 'rgba(255,255,255,0.8)',
  },
  sendBtn: {
    background: '#74b9ff',
    border: 'none',
    borderRadius: 8,
    padding: '5px 10px',
    cursor: 'pointer',
    fontSize: 14,
    color: 'white',
    fontWeight: 700,
    transition: 'background 0.12s',
  },
}
