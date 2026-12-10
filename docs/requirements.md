# MORPHIX – COMPLETE MASTER PROJECT REQUIREMENTS & DEVELOPMENT PLAN
### For Member 1 (Backend & AI Integration) and Member 3 (Frontend & Application Integration)

Team, this is the consolidated project requirement document for **MorphiX – AI-Powered Multimodal 3D Generation and Interaction Platform**.

Please use this as the common reference while developing your respective modules. The goal is to build a premium, functional, AI-powered 3D platform with advanced interactions, collaboration, scientific visualization, and an impressive user experience.

**Important:** Please read the complete requirements before implementation. Do not independently change shared API contracts, frontend architecture, or feature responsibilities without coordinating with the other members.

---

# 1. PROJECT VISION

MorphiX should be a platform where users can:

- Upload a 2D image and generate a 3D model using an available AI service.
- Upload multiple images of the same object to improve 3D reconstruction.
- Import existing 3D models.
- Explore and inspect models in a detailed interactive 3D viewer.
- Edit models using normal controls, voice commands, and hand gestures.
- Use an AI assistant to create, edit, inspect, and improve models.
- Explore a built-in library of sample 3D models.
- Explore scientific and nanotechnology structures.
- Collaborate with multiple users in shared 3D rooms.
- Control the same scene across multiple devices.
- Export and download 3D models.
- Learn gesture and voice controls through interactive tutorials.
- Use the application in English and Tamil.

The application should feel like a professional futuristic 3D creation and collaboration SaaS platform.

# 2. IMPORTANT PROJECT CONSTRAINTS

Our project must operate with a total budget of ₹0.

- No paid APIs or subscriptions.
- No credit card requirement.
- No paid cloud services or trials.
- No dedicated GPU.
- No local AI model training or inference.
- No custom ML model development.
- Use existing remotely hosted AI services only after verifying their free programmatic access.
- Hugging Face Spaces with Gradio API can be investigated, but do not assume every Space provides a usable API.
- Verify API access, free usage, output download support, permissions, limitations, and multi-image support before integration.
- If a genuinely free and usable provider cannot be found, report the limitation instead of pretending the feature works.

We must clearly distinguish between:
1. Actual AI-generated 3D geometry.
2. Local 3D editing and material changes.
3. Prebuilt sample models.
4. Scientific or conceptual visualizations.

Never claim that an AI geometry modification happened when only the color, lighting, or material changed.

# 3. TECHNOLOGY STACK

### Frontend
- React
- Vite
- JavaScript
- Tailwind CSS
- shadcn/ui
- Framer Motion
- Lucide React

### Backend
- Python
- FastAPI
- Uvicorn
- HTTPX
- Pillow
- Gradio Client, if supported by the selected provider

### 3D
- Three.js
- React Three Fiber
- Drei
- GLTFLoader
- OrbitControls
- TransformControls

### Gesture and Voice
- MediaPipe Tasks Vision
- Browser Web Speech API
- SpeechRecognition
- SpeechSynthesis

### Model Processing
- Trimesh
- Blender only if required and practical
- Appropriate loaders and exporters

### Storage
- SQLite if required
- Local file storage for development

# 4. MEMBER RESPONSIBILITIES

## Member 1 – Backend, AI Integration and Model Processing

Responsible for:

- FastAPI backend.
- Image upload and validation.
- AI provider research and integration.
- AI 2D-to-3D generation.
- Multi-image reconstruction if supported.
- Asynchronous generation jobs.
- Job status and progress.
- GLB model delivery.
- Model conversion and export.
- Model file storage.
- API error handling.
- Collaboration backend/WebSocket coordination.
- Room creation and room management APIs.
- Validation and security of incoming requests.

## Member 2 – 3D Viewer, Gestures and Voice

Responsible for:

- Interactive 3D viewer.
- Mouse-based 3D controls.
- Gesture recognition and interaction.
- Voice recognition and commands.
- Virtual grab and move.
- Air drawing.
- 3D inspection interactions.
- Advanced viewer controls.
- Collaboration interaction logic in coordination with Members 1 and 3.

## Member 3 – Frontend, Dashboard and Application Integration

Responsible for:

- Main React application.
- Dashboard and navigation.
- Main UI and reusable components.
- AI Creation Studio interface.
- AI Assistant interface.
- Model Library interface.
- Sample model library presentation.
- Nano Technology Studio interface.
- Model Editor interface.
- Gesture Academy interface.
- Voice Academy interface.
- Collaboration room UI.
- Settings and localization UI.
- Integration of Member 1's backend APIs.
- Integration of Member 2's viewer, gesture, and voice components.

Please coordinate all shared components and interfaces before implementation.

# 5. MAIN APPLICATION DASHBOARD

Create a professional dashboard with the following sidebar navigation:

1. Dashboard
2. AI Creation Studio
3. AI Assistant
4. 3D Studio
5. Model Editor
6. Sample Model Library
7. Nano Technology Studio
8. Deep 3D Inspector
9. Gesture Academy
10. Voice Academy
11. Smart Lighting Studio
12. MorphiX Crew Rooms
13. Collaboration Tools
14. Scene History
15. My Models
16. Settings

### Dashboard content

Include:

- Welcome section.
- Create New 3D Model.
- Upload Image.
- AI Assistant shortcut.
- Recent Models.
- Recently Edited Models.
- Sample Model Library shortcut.
- Nano Technology shortcut.
- Create/Join Collaboration Room.
- Recent Activity.
- Model Generation History.
- Interaction Status.
- Quick access to viewer and editing tools.

# 6. AI 2D-TO-3D GENERATION

Create an AI Creation Studio.

### Single-image generation

The user should be able to:

1. Upload an image.
2. Preview the uploaded image.
3. Validate image format and quality.
4. Submit it to the available AI provider.
5. Show generation progress.
6. Receive the generated 3D model.
7. Load the result into the 3D editor.
8. Inspect, edit, and export the model.

Supported image formats:
- PNG
- JPG
- JPEG
- WEBP

### Multi-image 3D reconstruction

Allow users to upload 6–10 photographs of the same physical object.

Provide guidance for:

- Front.
- Front-right.
- Right.
- Back-right.
- Back.
- Back-left.
- Left.
- Front-left.
- Top.
- Bottom, if accessible.

Include:

- Image previews.
- Add/remove image.
- Upload validation.
- Blur and quality warnings where feasible.
- Angle coverage guidance.
- Clear generation status.

Important: Multi-image reconstruction must only be advertised as functional if the selected AI provider actually supports multiple image inputs.

### AI generation requirements

- Asynchronous jobs.
- Job IDs.
- Queued, processing, completed, failed statuses.
- Progress stage.
- Error messages.
- Duplicate-request prevention.
- Timeouts and retry handling.
- Cancellation only if the provider supports it.
- Downloadable model output.

A single image cannot reveal hidden sides or internal geometry. Do not promise perfect reconstruction.

# 7. AI ASSISTANT

Create an AI Assistant with three modes.

### Create Mode

Example requests:

- Create a sports car.
- Generate a futuristic robot.
- Create a house model.
- Generate a chair.
- Create a 3D spaceship.

Text-to-3D must depend on verified provider availability.

### Edit Mode

Users can request:

- Change model color.
- Change material.
- Increase roughness.
- Make the surface metallic.
- Scale the model.
- Rotate the model.
- Move the model.
- Hide or show components.
- Duplicate or delete objects.
- Improve lighting.
- Change the background.

Support actual local operations where possible.

Advanced geometry modifications, such as adding new parts or reconstructing missing geometry, require a real AI geometry service.

### Inspect Mode

Users can ask:

- What is this model?
- What are its dimensions?
- How many meshes does it contain?
- What materials are used?
- Explain its components.
- What are its technical properties?

The assistant should respond using actual model data wherever possible.

### AI editing safety

Before destructive changes:

- Show the proposed operation.
- Ask for confirmation.
- Provide Preview, Apply, Cancel, and Restore options where feasible.
- Preserve the original model.

# 8. AI MODEL SUGGESTIONS AND AUTOMATIC ENHANCEMENT

Add an AI-powered improvement panel.

Analyze a model and recommend:

- Better details.
- Improved textures.
- Better materials.
- Improved lighting.
- Surface quality improvements.
- Proportion improvements.
- Alternative designs.
- Realistic appearance.
- Futuristic appearance.
- Missing visible components where supported.

Users should be able to select individual suggestions.

Also add an **Automatic Enhancement** option:

1. Analyze the model.
2. Recommend improvements.
3. Show the proposed changes.
4. Let the user preview where possible.
5. Apply the selected improvements.
6. Show the result.

Include:

- Before/After comparison.
- Undo/Redo.
- Revert to Original.
- Save as New Version.
- Preview Changes.

Clearly identify whether an enhancement is a material change, lighting change, local geometry operation, or actual AI-generated geometry modification.

# 9. INTERACTIVE 3D VIEWER

Create a detailed reusable 3D viewer.

Required features:

### Basic controls

- 360-degree rotation.
- Zoom in/out.
- Pan.
- Mouse controls.
- Extreme zoom for close inspection.
- Reset camera.
- Fullscreen.
- Auto-rotation.

### Visualization

- Textured mode.
- Wireframe mode.
- X-ray/transparency mode.
- Section/cross-section view.
- Exploded view for multi-part models.
- Bounding box.
- Mesh topology visualization.
- Normal visualization.

### Camera presets

- Front.
- Back.
- Top.
- Bottom.
- Left.
- Right.
- Perspective.
- Orthographic.

### Model inspection

Display:

- Dimensions.
- Vertices.
- Edges.
- Triangles.
- Mesh count.
- Material count.
- Texture information where available.
- Bounding box.
- Position.
- Rotation.
- Scale.
- File size where available.

### Advanced inspection

- Surface/face selection.
- Material selection.
- Component selection.
- Highlight components.
- Isolate components.
- Point-to-point measurement.
- Object labels.
- Available component names.

Do not invent internal components or labels for a single-mesh model.

X-ray and section views must reveal only geometry that exists in the loaded model.

# 10. BUILT-IN SAMPLE MODEL LIBRARY

Include 15–20 meaningfully different sample 3D models.

Suggested initial collection:

1. Sports Car.
2. Human Skeleton.
3. Castle.
4. Humanoid Robot.
5. Aircraft.
6. House.
7. Human Heart.
8. Smartphone.
9. Mechanical Engine.
10. Dinosaur.
11. Spacecraft.
12. Motorcycle.
13. Electric Guitar.
14. Chair.
15. Tree.
16. Industrial Gear Assembly.
17. Drone.
18. Sneaker.

Requirements:

- Model thumbnail.
- Model name.
- Category.
- Short description.
- Preview.
- Open in 3D Studio.
- Inspect model.
- Support mouse interaction.
- Use legally available assets with appropriate licenses.
- Do not require AI generation before opening a sample.

Where possible, use multi-part models with real component hierarchy.

# 11. NANO TECHNOLOGY STUDIO – NEW MODULE

Add a dedicated **Nano Technology Studio** to MorphiX.

This module should allow users to explore and create nanoscale scientific structures through interactive 3D visualization.

### Nano model library

Include suitable models such as:

1. Atom structures.
2. Molecules.
3. DNA double helix.
4. Graphene sheets.
5. Carbon nanotubes.
6. Fullerenes / Buckyballs.
7. Nanoparticles.
8. Nanowires.
9. Quantum dots.
10. Molecular machines.
11. Conceptual nanorobots.
12. Conceptual nanoscale drug-delivery systems.

### Nano Explorer

- Rotate and zoom into structures.
- Select individual atoms.
- Highlight bonds.
- Label atoms and molecular components.
- Change atom and bond colors.
- Show dimensions and units when known.
- Ball-and-stick representation.
- Space-filling representation.
- Wireframe representation.
- Animated molecular structure demonstrations where appropriate.

### AI Nano Creator

Example prompts:

- Create a carbon nanotube.
- Show a DNA double helix.
- Generate a graphene structure.
- Create a molecular model.
- Explain this molecular structure.

Use validated structural data or verified generation services. Do not claim unsupported scientific accuracy.

### Nano Learning Lab

- Beginner-friendly explanations.
- English and Tamil descriptions.
- Interactive labels.
- Step-by-step learning.
- Scientific measurements.
- Educational quizzes.

### Nano Design Mode

- Add or remove atoms.
- Add or remove bonds.
- Modify supported structures.
- Change visualization styles.
- Save custom structures.
- Export supported 3D models.

Important: Distinguish educational visualization from actual molecular dynamics, quantum simulation, or real nanotechnology engineering. Those require specialized scientific engines and validated data.

# 12. IMPORT AND EXPORT

### Import 3D files

Support where compatible:

- GLB.
- GLTF.
- OBJ.
- STL.
- FBX if a suitable loader/converter is available.
- PLY if compatible.

### Export

- GLB.
- GLTF.
- OBJ.
- STL.
- FBX only if a compatible converter is available.

Requirements:

- Preserve materials and textures where supported.
- OBJ may require ZIP containing OBJ, MTL, and texture files.
- STL is geometry-only.
- Support original model export.
- Support edited model export.
- Support selected component export where feasible.
- Support full-scene export where feasible.
- Validate uploaded files.
- Show errors for unsupported or corrupted files.

# 13. GESTURE CONTROL

Use browser webcam and MediaPipe Hand Landmarker.

### Required gestures

| Gesture | Action |
|---|---|
| Open palm | Rotate model |
| Pinch | Zoom |
| Fist | Stop interaction |
| Two fingers | Toggle wireframe |
| Thumbs up | Reset camera |
| Pinch and hold | Grab selected object |
| Move pinched hand | Move object |
| Release pinch | Drop object |
| Index finger | Air drawing |
| Point at object | Select object |
| Two hands | Optional scale/rotation |

### Gesture settings

- Webcam preview.
- Tracking status.
- Detected gesture.
- Landmark visualization.
- Sensitivity.
- Smoothing.
- Cooldown.
- Hand selection.
- Confidence information where available.

Requirements:

- Mouse controls remain available.
- Webcam starts only after permission.
- Process video locally in the browser where possible.
- Show active camera status.
- Stop camera and release resources when disabled.
- Do not stream webcam video to collaborators by default.

# 14. VOICE CONTROL

Use the browser Web Speech API.

### Example commands

- Rotate left.
- Rotate right.
- Zoom in.
- Zoom out.
- Reset view.
- Show wireframe.
- Show texture.
- Stop rotation.
- Generate model.
- Download GLB.
- Download OBJ.
- Download STL.
- Grab object.
- Inspect model.
- Show dimensions.
- Enable X-ray.
- Change lighting.
- Change material.
- Undo.
- Redo.
- Create room.
- Start presentation.

### Voice interface

- Microphone permission.
- Listening indicator.
- Speech-to-text feedback.
- Command history.
- Spoken responses where supported.
- Error handling.
- Destructive-action confirmation.
- Keyboard fallback.

Voice generation and download actions should call callbacks provided by the main frontend integration.

English and Tamil voice support must reflect actual browser recognition and installed speech-voice availability. Do not promise universal Tamil recognition.

# 15. GESTURE ACADEMY

Create a dedicated interactive tutorial.

Include:

- Live webcam preview.
- Camera permission explanation.
- Animated gesture demonstrations.
- Gesture instructions.
- Real-time gesture detection.
- Correct/incorrect feedback.
- Practice mode.
- Completion progress.
- Landmark visualization.
- Sensitivity settings.

Users should be able to learn every supported gesture before using it in the 3D Studio.

# 16. VOICE ACADEMY

Create a dedicated voice tutorial.

Include:

- Microphone test.
- Example voice commands.
- Listening status.
- Live speech recognition feedback.
- Command history.
- Spoken response examples.
- English and Tamil language options where supported.
- Keyboard fallback guidance.

# 17. MORPHIX CREW ROOMS – MULTI-USER COLLABORATION

Create a real-time collaborative 3D workspace.

### Room features

- Create room.
- Join using room code.
- Unique room code.
- Invite link.
- Copy invite link.
- QR-code invitation.
- Scan QR from another device.
- Manual room code entry.
- Participant list.
- Leave room.
- Close room.
- Reconnect after disconnection.

QR codes must be generated from a real valid room invitation URL or secure join token. Do not use decorative or fake QR codes.

### Shared scene

Multiple users should be able to:

- Join the same room.
- View the same 3D scene.
- Add multiple models.
- Combine models into one scene.
- Move, rotate, and scale models.
- Select objects.
- Change supported materials.
- Change lighting.
- Add annotations.
- Take measurements.
- Use gestures, voice, and mouse controls.

### Participant identity

- Unique participant name.
- Avatar or initials.
- Participant color.
- Online/offline status.
- Remote cursor.
- Selected object indicator.
- Current activity.
- Presenter/controller indicator.

### Presenter mode

- Presenter mode.
- Audience mode.
- Request control.
- Grant control.
- Handoff control.
- Presenter-owned camera and scene controls.
- Voting and live results.

### Selected advanced collaboration features

1. Virtual Grab and Move.
2. Air Drawing.
3. Shared Scene History.
4. Multi-User Avatar and Cursor.
5. Smart Lighting Studio.
6. 3D Measurement.
7. Collaborative Voting.
8. Presenter Mode.
9. Multi-Device Control Handoff.

### Collaboration architecture

Coordinate the frontend with Member 1's backend/WebSocket service.

Synchronize compact scene events rather than repeatedly sending full models or video.

Shared state should include:

- Model transforms.
- Scene models.
- Object selection.
- Visibility.
- Supported material changes.
- Lighting.
- Annotations.
- Measurements.
- Presentation state.
- Shared history.

Keep personal device state local:

- Webcam.
- Microphone.
- UI layout.
- Personal camera preferences.

Handle concurrent edits, control permissions, reconnects, and event validation.

# 18. SMART LIGHTING STUDIO

Add a dedicated lighting workspace.

Presets:

- Studio.
- Natural.
- Dramatic.
- Neon.
- Soft.

Controls:

- Light intensity.
- Light direction.
- Background.
- Shadows.
- Environment lighting.
- Preview changes.

Support shared lighting in collaboration rooms where appropriate.

# 19. ADDITIONAL ADVANCED 3D TOOLS

- Laser pointer.
- Automatic 360-degree rotation.
- Cinematic presentation.
- Dual-model comparison.
- Multi-model workspace.
- Exploded view.
- Model isolation.
- Section view.
- Mesh health checks.
- Object grouping.
- Object hierarchy.
- Annotations.
- Measurement tools.

# 20. ENGLISH AND TAMIL LANGUAGE SUPPORT

Provide a language selector.

Languages:

- English.
- Tamil.

The language setting should affect:

- Navigation.
- Dashboard.
- Buttons and menus.
- Settings.
- AI assistant responses.
- Gesture Academy.
- Voice Academy.
- Notifications.
- Errors.
- Tutorials.
- Help and onboarding.
- Nano Technology Studio educational explanations.

Use proper translations rather than mixing random English and Tamil text.

# 21. SCENE HISTORY AND VERSION CONTROL

Include:

- Undo.
- Redo.
- Shared scene history.
- Local edit history.
- Before/After comparison.
- Restore original.
- Save new version.
- Action timeline.
- Shared history synchronization in Crew Rooms.

# 22. UI/UX DESIGN REQUIREMENTS

Use a premium dark futuristic design.

### Theme: Obsidian Black + Neon Violet

- Background: #09090B
- Surface: #18181B
- Primary: #8B5CF6
- Accent: #22D3EE
- Primary text: #F8FAFC
- Secondary text: #A1A1AA
- Success: #10B981
- Error: #F43F5E

Font: Plus Jakarta Sans.

Design characteristics:

- Professional SaaS interface.
- Subtle glassmorphism.
- Smooth transitions.
- Rounded cards.
- Consistent spacing.
- Clean typography.
- Responsive layout.
- High-quality icons.
- Functional loading states.
- Empty states.
- Error states.
- Tooltips.
- Confirmation dialogs.
- Accessible controls.

Avoid excessive animations and effects that reduce performance.

### 3D Studio layout

**Top toolbar**
- Model name.
- Save.
- Undo/Redo.
- Textured/Wireframe.
- Camera presets.
- Fullscreen.
- Export.

**Left panel**
- Object hierarchy.
- Model selection.
- Add object.
- Scene management.
- Layers.

**Center**
- Large 3D viewport.
- Mouse controls.
- Gesture controls.
- Selection and transform gizmos.
- Measurement and annotation overlays.

**Right panel**
- Object properties.
- Transform controls.
- Material editor.
- Lighting.
- Model information.
- AI Assistant.
- AI suggestions.

**Bottom panel**
- Gesture status.
- Voice status.
- Scene history.
- Participant list.
- Collaboration status.

# 23. PERFORMANCE AND SECURITY

- Lazy-load heavy modules.
- Avoid unnecessary React rerenders.
- Dispose unused Three.js geometry, materials, and textures.
- Use efficient rendering.
- Limit simultaneous heavy models.
- Provide adaptive quality where feasible.
- Debounce expensive controls.
- Smooth gesture recognition.
- Optimize uploaded images.
- Prevent duplicate AI requests.
- Cache model assets where appropriate.
- Handle timeouts and failures.
- Validate uploaded files.
- Validate room events on the backend.
- Protect room permissions.
- Avoid sending unnecessary video or large assets over WebSockets.
- Never expose API keys in frontend code.
- Never commit secrets, `.env` files, `node_modules`, virtual environments, uploaded images, or generated model files.

# 24. BACKEND API CONTRACT

Please keep the following shared API contract unless the team explicitly agrees to change it.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Backend health |
| POST | `/api/generate` | Upload image and create generation job |
| GET | `/api/status/{job_id}` | Check generation status |
| GET | `/api/models/{job_id}` | Retrieve generated GLB |
| GET | `/api/download/{job_id}/{format}` | Download model in supported format |

### Expected responses

Health:

`{"status":"ok"}`

Generation request:

- Multipart image upload.
- Return queued job ID.

Status:

- queued
- processing
- completed
- failed
- stage
- model_url
- error

The frontend should use:

`VITE_API_BASE_URL`

Development addresses:

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:8000`

Coordinate any additional collaboration, room, model conversion, or Nano data endpoints before implementation.

# 25. SHARED FRONTEND INTEGRATION CONTRACTS

We should agree on three common interfaces.

### ModelControlInterface

One consistent control system for:

- Mouse.
- Gesture.
- Voice.
- Toolbar actions.

Avoid conflicts when multiple input methods operate simultaneously.

### SceneStateInterface

One consistent scene state for:

- Models.
- Transforms.
- Materials.
- Selection.
- Visibility.
- History.

### CollaborationInterface

One consistent collaboration interface for:

- Rooms.
- Participants.
- Permissions.
- Shared scene events.
- Presenter control.
- History synchronization.

Member 3 should integrate Member 2's viewer as a reusable component, not duplicate its logic.

Expected reusable component:

`ModelViewer`

Props:

- `modelUrl`
- `gestureEnabled`
- `voiceEnabled`
- `onGenerate`
- `onDownload`
- `onError`

It must work with a sample GLB even before the AI backend is ready.

# 26. DEVELOPMENT PRIORITIES

Please develop in phases rather than attempting every feature at once.

### Phase 1 – Working Foundation

- React application.
- Dashboard.
- FastAPI backend.
- API health.
- Image upload.
- Sample GLB loading.
- Interactive mouse-controlled 3D viewer.
- Basic export.

### Phase 2 – AI Generation

- Verify free hosted AI provider.
- Integrate generation.
- Job status.
- GLB delivery.
- Error handling.
- Multi-image support only if verified.

### Phase 3 – Editing and Inspection

- Material editing.
- Object transforms.
- Undo/Redo.
- Wireframe.
- X-ray.
- Camera presets.
- Inspector statistics.
- Component selection.

### Phase 4 – Gesture and Voice

- MediaPipe hand tracking.
- Gesture controls.
- Voice commands.
- Gesture Academy.
- Voice Academy.

### Phase 5 – AI Assistant and Enhancement

- Create/Edit/Inspect modes.
- Model suggestions.
- Automatic enhancement.
- Before/After.
- Version history.

### Phase 6 – Collaboration

- Create and join rooms.
- WebSocket synchronization.
- Multiple models in one scene.
- Participant cursors.
- Virtual grab and move.
- Air drawing.
- Presenter mode.
- Handoff.
- Voting.
- Shared history.
- QR invitations.

### Phase 7 – Specialized Modules

- Nano Technology Studio.
- Smart Lighting Studio.
- Sample Model Library.
- Advanced inspection.
- Measurement tools.
- English and Tamil localization.

### Phase 8 – Final Integration

- Performance optimization.
- Error handling.
- Browser testing.
- Multiple device testing.
- Final UI polish.
- Hackathon demonstration preparation.

# 27. GIT AND TEAM COORDINATION

Suggested branches:

- `main` – stable application.
- `develop` – integration.
- `feature/ai-backend` – Member 1.
- `feature/gesture-voice-viewer` – Member 2.
- `feature/frontend` – Member 3.

Rules:

- Do not overwrite another member's files.
- Do not independently modify shared contracts.
- Communicate before changing common components.
- Commit only completed, testable work.
- Merge through develop.
- Test integrations before merging to main.

# 28. REQUIRED DELIVERABLES FROM EACH MEMBER

### Member 1

1. Working FastAPI backend.
2. Verified AI provider report.
3. Image upload and validation.
4. Generation job system.
5. GLB output delivery.
6. Model import/export processing.
7. Collaboration backend plan and implementation.
8. API documentation.
9. Honest report of unsupported or blocked provider-dependent features.

### Member 2

1. Reusable interactive 3D viewer.
2. Mouse controls.
3. Gesture controls.
4. Voice controls.
5. Advanced inspection.
6. Virtual grab and move.
7. Air drawing.
8. Collaboration interaction integration.

### Member 3

1. Complete React application shell.
2. Dashboard.
3. Sidebar and navigation.
4. AI Creation Studio.
5. AI Assistant UI.
6. Sample Model Library UI.
7. Nano Technology Studio UI.
8. Model Editor UI.
9. Gesture Academy.
10. Voice Academy.
11. Crew Rooms UI.
12. Smart Lighting Studio UI.
13. Settings and localization.
14. Integration of Member 1 and Member 2 modules.

# 29. IMPORTANT FINAL INSTRUCTIONS

Please follow these principles throughout development:

1. Build working features, not just attractive static screens.
2. Keep the application modular and reusable.
3. Use real sample models and real model files.
4. Do not use fake AI generation or fake progress.
5. Do not promise unsupported AI features.
6. Keep the application compatible with normal laptops.
7. Do not require a dedicated GPU.
8. Respect the ₹0 budget.
9. Coordinate API and component contracts.
10. Test each phase before moving to the next.
11. Prioritize a working MVP before adding advanced features.
12. Report technical blockers early.

**Our goal is not simply to create a 3D model viewer. We want MorphiX to become a complete AI-powered 3D creation, editing, scientific exploration, inspection, and real-time collaboration platform.**

Please review these requirements, confirm your responsibilities, and begin with the Phase 1 foundation. Share your planned folder structure, APIs, dependencies, and integration points with the team before making changes to shared files.