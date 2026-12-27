# Ragdoll

3D physics ragdoll sandbox: lathe-modeled humans with procedural PBR textures (three.js + cannon-es).

    npm i && npm run dev

## Controls
- Left-drag: grab a body part
- Right-drag: orbit; wheel: zoom
- Buttons: spawn another human, reset

## Files
- `src/physics.js` – cannon-es world, `spawnHuman`
- `src/human.js` – lathe meshes for the human
- `src/textures.js` – procedural PBR textures
- `src/main.js` – scene, input, UI
- `src/physics.test.mjs` – `npm test`
