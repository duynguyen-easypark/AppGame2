import express from 'express'
import { createServer } from 'http'
import { Server } from 'socket.io'
import { fileURLToPath } from 'url'
import path from 'path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const httpServer = createServer(app)
const io = new Server(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
})

// ─── Personality config ───────────────────────────────────────────────────────
const PERSONALITIES = [
  'The Stoic',
  'The Chaos Gremlin',
  'The Overthinker',
  'The Hype Machine',
  'The Philosopher',
  'The Sleepy Sage',
]

const AVATAR_COLORS = [
  '#FFB3BA', // soft pink
  '#FFDFBA', // peach
  '#BAFFC9', // mint
  '#BAE1FF', // sky blue
  '#E8BAFF', // lavender
  '#FFF5BA', // butter yellow
  '#C9FFE5', // seafoam
  '#FFB3E6', // rose
]

// ─── Dialogue engine ──────────────────────────────────────────────────────────
const LINES = {
  'The Stoic': {
    'The Chaos Gremlin':  ["...chaos is inefficient.", "I have calculated a 94% probability that you need to calm down.", "Noted. Moving on."],
    'The Overthinker':    ["You worry the precise correct amount.", "Less thought, more action.", "..."],
    'The Hype Machine':   ["Please lower your voice.", "Enthusiasm logged.", "I see your point. No."],
    'The Philosopher':    ["Silence is the wisest answer.", "Agreed. Obviously.", "We understand each other."],
    'The Sleepy Sage':    ["We are the same, you and I.", "Rest is tactical.", "...zzz... agreed."],
    _default:             ["...", "I see you.", "Acknowledged.", "...processing."],
  },
  'The Chaos Gremlin': {
    'The Stoic':          ["WHY ARE YOU SO CALM?!", "omg just feel something 😤", "we could be running on the walls rn tho"],
    'The Overthinker':    ["ok but what if we just... didn't think? 👀", "chaos is just unscheduled spontaneity!!", "YOLO is a philosophy fr"],
    'The Hype Machine':   ["YESSS MY PEOPLE 🔥", "ok we're doing this let's GO", "CHAOS + HYPE = UNSTOPPABLE"],
    'The Philosopher':    ["philosophy is just chaos with a thesis lol", "have u considered we should do parkour", "existence is a vibe and vibes are chaotic"],
    'The Sleepy Sage':    ["WAKEY WAKEY sleepy bestie ☀️", "how r u asleep there is SO MUCH happening", "nap time is cheating at life"],
    _default:             ["heyyy bestie 💅", "wanna cause a little chaos?", "ok but plot twist:", "WHAT IF—"],
  },
  'The Overthinker': {
    'The Stoic':          ["Do you think your silence is meaningful or just... comfortable?", "I've been analysing your aura for 3 minutes.", "I prepared 47 conversation topics."],
    'The Chaos Gremlin':  ["Wait, were we supposed to plan this?", "I have concerns but also I'm excited?", "Risk assessment says... maybe?"],
    'The Hype Machine':   ["Ok I'm hyped but what are the failure modes?", "I appreciate the energy AND the contingency plans?", "Let me make a pros/cons list first."],
    'The Philosopher':    ["Is overthinking a form of deep presence?", "I've been thinking about thinking and now I'm stuck.", "Do you also replay conversations from 2017?"],
    'The Sleepy Sage':    ["How do you just... let things go?", "Do you dream about things you didn't say?", "Teach me your ways please."],
    _default:             ["I prepared 3 conversation topics just in case.", "No but did you consider ALL the outcomes?", "What if this interaction changes everything?"],
  },
  'The Hype Machine': {
    _default: ["LET'S GOOO 🔥", "YOU ARE AMAZING!!", "THIS IS THE BEST DAY EVER", "WE'RE DOING THIS!!", "I BELIEVE IN YOU 1000%", "YESSS QUEEN/KING 👑"],
  },
  'The Philosopher': {
    'The Stoic':          ["Two rivers run silent to the same sea.", "Eloquence is the courage of brevity.", "Indeed."],
    'The Chaos Gremlin':  ["Entropy is just the universe choosing freely.", "Perhaps disorder is the truest order.", "Fascinating. Chaotic, but fascinating."],
    'The Overthinker':    ["The unexamined thought is not worth thinking.", "Reflection is the shadow of action.", "Socrates would approve."],
    'The Hype Machine':   ["If the universe is indifferent, enthusiasm is the only rational response.", "Joy is a philosophical position.", "Momentum is a metaphor. Carry on."],
    'The Sleepy Sage':    ["The sage who sleeps has already arrived.", "Rest is its own kind of knowing.", "We are brothers in stillness."],
    _default:             ["If a tree falls in an empty forest, does this conversation matter?", "Perhaps we are NPCs in someone else's dream.", "The real hangout was the friends we met along the way."],
  },
  'The Sleepy Sage': {
    _default: ["*yawns* ...profound.", "mmmm yes... wisdom... *dozes*", "the secret to life is... *falls asleep*", "👁️ ...💤", "every ending is... a nap... before the next thing", "still waters run... zzzz"],
  },
}

function getAIResponse(personality1, personality2) {
  const bucket = LINES[personality1]
  if (!bucket) return "Hey there! 👋"
  const lines = bucket[personality2] || bucket._default || ["👋"]
  return lines[Math.floor(Math.random() * lines.length)]
}

// ─── Room state ───────────────────────────────────────────────────────────────
/** @type {Record<string, { id: string, position: number[], personality: string, color: string, emote: string|null }>} */
const players = {}
let colorIndex = 0

// ─── Socket.io ────────────────────────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log(`[+] ${socket.id} connected  (${Object.keys(players).length + 1} online)`)

  const personality = PERSONALITIES[Math.floor(Math.random() * PERSONALITIES.length)]
  const color = AVATAR_COLORS[colorIndex++ % AVATAR_COLORS.length]

  const me = { id: socket.id, position: [0, 0, 0], personality, color, emote: null, name: personality }

  // 1. Send current room state to new player (before adding them)
  socket.emit('roomState', { players, myId: socket.id, myPlayer: me })

  // 2. Register player and broadcast to others
  players[socket.id] = me
  socket.broadcast.emit('playerJoined', me)

  // ── Events ──────────────────────────────────────────────────────────────────

  socket.on('move', ({ position }) => {
    if (!players[socket.id]) return
    players[socket.id].position = position
    socket.broadcast.emit('playerMoved', { id: socket.id, position })
  })

  socket.on('chat', ({ targetId }) => {
    const from = players[socket.id]
    const to = players[targetId]
    if (!from || !to) return

    // Both sides get a personality-flavoured reply
    socket.emit('startConversation', {
      speakerId: socket.id,
      dialogue: getAIResponse(from.personality, to.personality),
    })
    const targetSocket = io.sockets.sockets.get(targetId)
    if (targetSocket) {
      targetSocket.emit('startConversation', {
        speakerId: targetId,
        dialogue: getAIResponse(to.personality, from.personality),
      })
    }
  })

  socket.on('setName', ({ name }) => {
    if (!players[socket.id]) return
    const trimmed = String(name).trim().slice(0, 24)
    if (!trimmed) return
    players[socket.id].name = trimmed
    io.emit('playerUpdated', { id: socket.id, name: trimmed })
  })

  socket.on('setColor', ({ color }) => {
    if (!players[socket.id]) return
    if (!/^#[0-9a-fA-F]{6}$/.test(color)) return
    players[socket.id].color = color
    io.emit('playerUpdated', { id: socket.id, color })
  })

  socket.on('chatMessage', ({ text }) => {
    if (!players[socket.id]) return
    const trimmed = String(text).trim().slice(0, 200)
    if (!trimmed) return
    io.emit('chatMessage', {
      id: Date.now() + socket.id,
      playerId: socket.id,
      name: players[socket.id].name || players[socket.id].personality,
      color: players[socket.id].color,
      text: trimmed,
    })
  })

  socket.on('emote', ({ type }) => {
    if (!players[socket.id]) return
    players[socket.id].emote = type
    io.emit('playerEmote', { id: socket.id, type })
    setTimeout(() => {
      if (players[socket.id]) {
        players[socket.id].emote = null
        io.emit('playerEmote', { id: socket.id, type: null })
      }
    }, 3000)
  })

  socket.on('disconnect', () => {
    console.log(`[-] ${socket.id} disconnected`)
    delete players[socket.id]
    io.emit('playerLeft', { id: socket.id })
  })
})

// ─── Static serving (production build) ───────────────────────────────────────
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'dist')))
  app.get('*', (_, res) => res.sendFile(path.join(__dirname, 'dist', 'index.html')))
}

const PORT = process.env.PORT || 3001
httpServer.listen(PORT, () => {
  console.log(`\n✨ Pulse Space server → http://localhost:${PORT}`)
  console.log(`   ngrok usage: ngrok http 3000  (Vite proxies /socket.io → ${PORT})\n`)
})
