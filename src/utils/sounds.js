// Procedural sounds via Web Audio API — no external files needed
let ctx = null

function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)()
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function tone({ freq = 440, type = 'sine', duration = 0.12, gain = 0.25, slide = null, delay = 0 }) {
  const c = getCtx()
  const t = c.currentTime + delay
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.connect(g)
  g.connect(c.destination)
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (slide) osc.frequency.linearRampToValueAtTime(slide, t + duration)
  g.gain.setValueAtTime(0.001, t)
  g.gain.linearRampToValueAtTime(gain, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.001, t + duration)
  osc.start(t)
  osc.stop(t + duration + 0.01)
}

// ─── One-shot effects ─────────────────────────────────────────────────────────

export function playClick() {
  tone({ freq: 600, slide: 300, type: 'sine', duration: 0.08, gain: 0.18 })
}

export function playMessage() {
  tone({ freq: 880, duration: 0.14, gain: 0.2 })
  tone({ freq: 1108, duration: 0.18, gain: 0.16, delay: 0.09 })
}

export function playJoin() {
  ;[440, 554, 659, 880].forEach((freq, i) =>
    tone({ freq, duration: 0.18, gain: 0.18, delay: i * 0.08 }),
  )
}

export function playLeave() {
  ;[660, 494, 330].forEach((freq, i) =>
    tone({ freq, duration: 0.14, gain: 0.14, delay: i * 0.07 }),
  )
}

export function playConversation() {
  tone({ freq: 740, duration: 0.1, gain: 0.18 })
  tone({ freq: 988, duration: 0.14, gain: 0.14, delay: 0.07 })
}

export function playEmote(type) {
  if (type === 'wave') {
    tone({ freq: 660, duration: 0.15, gain: 0.2 })
    tone({ freq: 880, duration: 0.15, gain: 0.15, delay: 0.1 })
  } else if (type === 'dance') {
    ;[330, 415, 494, 415, 330].forEach((freq, i) =>
      tone({ freq, type: 'square', duration: 0.09, gain: 0.12, delay: i * 0.08 }),
    )
  } else if (type === 'cheer') {
    ;[523, 659, 784, 1047].forEach((freq, i) =>
      tone({ freq, duration: 0.14, gain: 0.2, delay: i * 0.055 }),
    )
  }
}

// ─── Background ambient music (cute music-box style) ─────────────────────────
//
// Uses a look-ahead scheduler (Chris Wilson pattern) to play a looping
// C-major pentatonic melody with a triangle+overtone "music box" timbre.
// No external files — 100% Web Audio API.

// [freq Hz, duration in beats]  — C major pentatonic, 90 BPM feel
const MELODY = [
  [523.25, 1], // C5
  [392.00, 1], // G4
  [440.00, 1], // A4
  [523.25, 2], // C5 hold
  [392.00, 1], // G4
  [329.63, 1], // E4
  [392.00, 1], // G4
  [440.00, 2], // A4 hold
  [329.63, 1], // E4
  [261.63, 1], // C4
  [329.63, 1], // E4
  [392.00, 2], // G4 hold
  [440.00, 1], // A4
  [523.25, 1], // C5
  [659.25, 1], // E5
  [523.25, 2], // C5 hold
  [440.00, 1], // A4
  [392.00, 1], // G4
  [329.63, 1], // E4
  [261.63, 4], // C4 long hold (phrase end)
]

const BEATS_PER_SEC = 1.5  // 90 BPM
const LOOKAHEAD_SEC = 0.3  // schedule this far ahead
const TICK_MS = 100        // how often the scheduler runs

// Play a single music-box note: triangle + 3rd harmonic → glockenspiel/music-box tone
function musicBoxNote(c, masterGain, freq, time) {
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, time)
  g.gain.linearRampToValueAtTime(0.13, time + 0.006)  // sharp attack
  g.gain.setTargetAtTime(0.0001, time + 0.018, 0.32)  // long, musical decay
  g.connect(masterGain)

  const o1 = c.createOscillator()
  const o2 = c.createOscillator()
  const g2 = c.createGain()

  o1.type = 'triangle'          // warm fundamental
  o1.frequency.value = freq
  o2.type = 'sine'              // metallic brightness (3rd harmonic)
  o2.frequency.value = freq * 3
  g2.gain.value = 0.18

  o1.connect(g)
  o2.connect(g2)
  g2.connect(g)

  o1.start(time); o1.stop(time + 2.5)
  o2.start(time); o2.stop(time + 2.5)
}

let ambientState = null

export function startAmbient() {
  if (ambientState) return
  const c = getCtx()

  const masterGain = c.createGain()
  masterGain.gain.setValueAtTime(0, c.currentTime)
  masterGain.gain.linearRampToValueAtTime(1.0, c.currentTime + 1.5) // fade in
  masterGain.connect(c.destination)

  // Very soft bass anchor on C2 (barely audible, adds warmth)
  const bassOsc = c.createOscillator()
  const bassGain = c.createGain()
  bassOsc.type = 'sine'
  bassOsc.frequency.value = 65.41 // C2
  bassGain.gain.setValueAtTime(0, c.currentTime)
  bassGain.gain.linearRampToValueAtTime(0.018, c.currentTime + 2)
  bassOsc.connect(bassGain)
  bassGain.connect(masterGain)
  bassOsc.start()

  let melodyIdx = 0
  let nextNoteTime = c.currentTime + 0.5

  function tick() {
    if (!ambientState) return
    while (nextNoteTime < c.currentTime + LOOKAHEAD_SEC) {
      const [freq, beats] = MELODY[melodyIdx % MELODY.length]
      musicBoxNote(c, masterGain, freq, nextNoteTime)
      nextNoteTime += beats / BEATS_PER_SEC
      melodyIdx++
    }
    ambientState.timer = setTimeout(tick, TICK_MS)
  }

  ambientState = { masterGain, bassOsc, timer: null }
  tick()
}

export function stopAmbient() {
  if (!ambientState) return
  clearTimeout(ambientState.timer)
  const { masterGain, bassOsc } = ambientState
  ambientState = null
  const c = getCtx()
  masterGain.gain.linearRampToValueAtTime(0, c.currentTime + 1.2)
  setTimeout(() => { try { bassOsc.stop() } catch (_) {} }, 1300)
}

export function isAmbientPlaying() {
  return !!ambientState
}
