# MorphiX combined development project

One React/Vite frontend combining Member 2 and Member 3. Run `cd frontend`, `npm install`, `npm run dev`. Copy `.env.example` to `.env` if needed. Backend is not bundled; use Member 1's existing FastAPI at localhost:8000.

## Implemented in this revision
- One shell and 16 module routes; available dashboard/landing/module CSS preserved; additional scoped CSS.
- GLB viewer, camera controls, wireframe, transparency, clipping, approximate explode, mesh selection, transform gizmos, color, lighting, style undo/redo, model statistics, two-point measurement, GLB/OBJ/STL export. OBJ export does not include textures.
- Browser hand tracking (remote model/WASM download, local CPU inference), palm/pinch/fist/two fingers/thumb heuristics, approximate selected mesh movement; voice recognition and typed fallback.
- WebSocket diagnostic transport, not a complete shared room protocol.
- Sample library and 77 GLB assets; educational schematic nano preview. Verify asset license before distribution.

## Remaining / limitations
Original Member 2 files and latest local auth/landing/layout files were not supplied; this is newly written replacement functionality, not a backup. Authentication is not included. AI provider, actual AI assistant, multi-image generation, room protocol, remote cursors, voting, presenter/handoff, air drawing, full scene history, multi-model scene, full localization, advanced import formats and scientific validation remain incomplete. Explode is approximate and depends on mesh origins. Measurements are model units. Style undo does not undo geometry transforms. Browser permissions and MediaPipe downloads required; this is a specific exception to no local generative AI inference. No AI speed claim. Full master requirements and prompts included as backlog.

## Validation
Archive and static source checks only; npm dependency installation/build and browser testing were not possible in this environment. Do not overwrite your local project; compare files first.
