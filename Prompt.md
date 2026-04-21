# Role
Expert Full-Stack Game Architect (Three.js + Socket.io + Node.js).

# Task
Build "Pulse Space": A 3D browser-based social hangout. It must be a "Full-Stack" solution (Client + Server) that runs locally and is accessible via ngrok.

# Technical Specification
- Frontend: Vite + React + React Three Fiber (R3F) + Socket.io-client.
- Backend: Node.js + Express + Socket.io.
- Physics/Pathing: Pathfinding.js (Grid-based NavMesh).
- Aesthetics: Low-poly, "Cozy-Web" (Soft lighting, pastel beans, floating UI).

# Critical Gaps to Address (Logic Fixes)

## 1. State Synchronization (The "Handshake")
- **The Gap:** New players must see everyone exactly where they are.
- **Requirement:** Upon 'connection', the Server must emit a `roomState` event containing the full `players` object. The Client must then instantiate all existing players before starting the game loop.

## 2. NavMesh & Movement Logic
- **The Gap:** Clicking obstacles or clicking while moving.
- **Requirement:** - Create a 20x20 navigation grid. Define specific "Zone" coordinates as "Unwalkable" (where the 3D rocks/trees are).
    - Use `pathfinding.findPath()` to generate a series of waypoints.
    - Implement a `currentTargetIndex` logic so the avatar moves sequentially through points using `Vector3.lerp`.

## 3. Personality-Driven Dialogue Hook
- **The Gap:** Dialogue usually feels static.
- **Requirement:** - Each avatar has a `personality` (e.g., "The Stoic", "The Chaos Gremlin").
    - Implement a `chat` event: When Player A clicks Player B, the server emits a `startConversation` event. 
    - Include a helper function `getAIResponse(p1, p2)` that returns a witty, personality-clashing line of text to be displayed in a 3D `<Html>` speech bubble.

## 4. UI/UX "Juice"
- **Name Tags:** Always face the camera (use <Billboard> from Drei).
- **Emote Sync:** When a user clicks 'Dance', the server broadcasts `playerEmote`. All clients must trigger that specific animation on that player's ID.
- **Smoothness:** Use `dampLookAt` so characters turn smoothly toward their walking direction.

# Output Files Required
1. `package.json`: With all necessary dependencies (three, @types/three, @react-three/fiber, @react-three/drei, socket.io, socket.io-client, pathfinding, gsap, express).
2. `server.js`: The Node/Socket.io logic including the state management.
3. `src/Game.jsx`: The R3F Canvas and Socket.io listener logic.
4. `src/components/Avatar.jsx`: Logic for both Local and Remote beans.
5. `src/utils/pathfinding.js`: The grid setup and path calculation helper.

# Strict Guardrails
- USE JAVASCRIPT/REACT ONLY. NO PYTHON.
- Ensure the socket connects to `window.location.hostname` to support ngrok tunneling.
- Use simple Three.js primitives (CapsuleGeometry, BoxGeometry) to ensure the game is lightweight and requires zero external assets.