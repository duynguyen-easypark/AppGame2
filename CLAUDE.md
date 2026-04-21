# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Pulse Space** — a 3D browser-based social hangout game. Full-stack: React Three Fiber frontend + Node.js/Socket.io backend, accessible locally and via ngrok.

See `Prompt.md` for the complete specification and critical implementation requirements.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Vite + React + React Three Fiber (R3F) + `@react-three/drei` |
| Backend | Node.js + Express + Socket.io |
| Pathing | Pathfinding.js (grid-based NavMesh) |
| Animation | GSAP |
| Tunneling | ngrok (socket must connect to `window.location.hostname`) |

## Commands

```bash
# Install dependencies
npm install

# Run backend
node server.js

# Run frontend (dev)
npm run dev

# Build frontend
npm run build
```

## Intended File Structure

```
GameApp_v2/
├── package.json
├── server.js                   # Node/Express/Socket.io — room state, player sync, emotes
├── src/
│   ├── Game.jsx                # R3F Canvas + Socket.io listener/event wiring
│   ├── components/
│   │   └── Avatar.jsx          # Local and Remote avatar beans (Capsule/Box primitives)
│   └── utils/
│       └── pathfinding.js      # 20×20 NavMesh grid, unwalkable zone setup, findPath helper
└── Prompt.md                   # Full specification
```

## Architecture

### Server (`server.js`)
- Maintains a `players` object (id → `{ position, personality, emote }`) as authoritative room state.
- On `connection`: emits `roomState` (full players snapshot) to the new client, then broadcasts `playerJoined`.
- Relays `move`, `chat`, and `emote` events; broadcasts `playerEmote` so all clients animate the correct avatar.

### Client (`src/Game.jsx`)
- On socket `roomState`: instantiate all existing remote avatars before starting the game loop.
- Click on terrain → compute path via `pathfinding.js` → emit `move` with waypoints.
- Click on another player → trigger `chat` → server responds with `startConversation` (personality-driven dialogue via `getAIResponse(p1, p2)`).

### Avatar (`src/components/Avatar.jsx`)
- **Local avatar**: follows NavMesh waypoints using `currentTargetIndex` + `Vector3.lerp`, `dampLookAt` for smooth heading.
- **Remote avatars**: interpolate to server-authoritative positions.
- Name tags use `<Billboard>` from Drei (always face camera).
- Dialogue shown in 3D `<Html>` speech bubble.

### NavMesh (`src/utils/pathfinding.js`)
- 20×20 `PF.Grid`; mark obstacle zones (rocks/trees) as unwalkable.
- Export a `findPath(grid, x1, y1, x2, y2)` helper — returns array of `[col, row]` waypoints.
- World ↔ grid coordinate mapping must be consistent between client and server.

## Key Requirements (from Prompt.md)

1. **State sync on join** — new client receives full `roomState` before rendering.
2. **NavMesh movement** — waypoint-by-waypoint lerp; obstacle cells block pathing.
3. **Personality dialogue** — each avatar has a personality type; `getAIResponse` returns a clashing one-liner.
4. **UI juice** — `<Billboard>` name tags, `dampLookAt` rotation, synced emote broadcast.
5. **Zero external assets** — use only `CapsuleGeometry` / `BoxGeometry` primitives.
