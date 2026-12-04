# MorphiX — Phase 1 starter

Requires Node 22 (or compatible Vite-supported Node) and npm. From the extracted root:

```
cd frontend
npm install
npm run dev
```
Open the URL printed by Vite. `npm run build` checks the production build.

Implemented: landing with procedural rotating 3D demo, dashboard, 16 module routes, tab navigation, local GLB import, basic mouse viewer, single-image upload and real API polling when backend is available. Demo wireframe/rotation controls apply to the procedural sample only. Other module tabs explicitly indicate pending integration. No login/auth, AI provider, real collaboration, scientific library, gesture/voice, real analytics, or full editor is implemented. Original logo asset is included but wordmark is currently text. Studio is an initial reference-inspired layout, not pixel-identical. No external model assets required for demo. No fake progress.

Member 1 owns backend; Member 2 owns viewer/gestures/voice; Member 3 owns app shell and integration. Viewer currently a temporary implementation to replace or extend in coordination. See docs/requirements.md and docs/API.md. Use separate branches and pull requests. Do not commit secrets.
