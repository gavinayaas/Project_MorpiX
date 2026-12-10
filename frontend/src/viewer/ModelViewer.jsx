import { getToken } from "../services/auth";
import {
  Component,
  Suspense,
  useRef,
  useState,
  useEffect,
  useMemo,
} from "react";

import { Canvas, useFrame, useThree } from "@react-three/fiber";

import {
  Bounds,
  Center,
  OrbitControls,
  useGLTF,
  Html,
  Line,
  TransformControls,
  OrthographicCamera,
  PerspectiveCamera,
} from "@react-three/drei";

import {
  Box3,
  Vector3,
  Plane,
  Color,
  EdgesGeometry,
  LineSegments,
  LineBasicMaterial,
} from "three";

import { clone } from "three/addons/utils/SkeletonUtils.js";
import { VertexNormalsHelper } from "three/addons/helpers/VertexNormalsHelper.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { STLExporter } from "three/addons/exporters/STLExporter.js";
import { OBJExporter } from "three/addons/exporters/OBJExporter.js";

import { inspectModel } from "./modelControls";
import HandGestureController from "../gestures/HandGestureController";
import VoiceController from "../voice/VoiceController";

import SceneBridge from "./SceneBridge";

import useVirtualGrab, {
  DEFAULT_GRAB_SETTINGS,
} from "../gestures/useVirtualGrab";

import VirtualGrabController from "../gestures/VirtualGrabController";

import useAirDrawing, {
  DEFAULT_DRAWING_SETTINGS,
} from "../gestures/useAirDrawing";

import AirDrawingLayer from "../gestures/AirDrawingLayer";

import AirDrawingController, {
  DEFAULT_DISPLAY_SETTINGS,
} from "../gestures/AirDrawingController";

import useModelEditing, { DEFAULT_EDITING_SETTINGS } from "./useModelEditing";

import ModelEditingController from "./ModelEditingController";

import useStudioLighting from "./useStudioLighting";
import StudioLightingLayer from "./StudioLightingLayer";
import StudioLightingController from "./StudioLightingController";

import useCollaboration from "../collaboration/useCollaboration";
import CollaborationController from "../collaboration/CollaborationController";

import RemoteInteractionLayer, {
  RemoteCursorOverlay,
  assignCollaborationIds,
  applyRemoteTransform,
  applyRemoteCamera,
  serializeRemoteTransform,
  serializeRemoteCamera,
} from "../collaboration/RemoteInteractionLayer";

import StudioWorkspace from "../components/StudioWorkspace";

import { DEFAULT_MODULE_STATE, PERFORMANCE_PROFILES } from "./studioConfig";

import "./viewer.css";

import useSceneHistory from "./useSceneHistory";
import SceneHistoryController from "./SceneHistoryController";

/* =========================================
   ERROR BOUNDARY
========================================= */

class Boundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    this.props.onError?.(error);
  }

  render() {
    if (this.state.error) {
      return <p role="alert">Model load failed: {this.state.error.message}</p>;
    }

    return this.props.children;
  }
}

/* =========================================
   TOPOLOGY AND SURFACE NORMALS
========================================= */

function InspectionHelpers({ model, settings }) {
  const { scene } = useThree();
  const helpersRef = useRef([]);

  useEffect(() => {
    const helpers = [];

    model.traverse((object) => {
      if (!object.isMesh) return;

      if (settings.topology) {
        const helper = new LineSegments(
          new EdgesGeometry(object.geometry, 0),
          new LineBasicMaterial({
            color: 0xff6508,
          }),
        );

        helper.userData.inspectionHelper = true;

        object.add(helper);
        helpers.push(helper);
      }

      if (settings.normals && object.geometry.attributes.normal) {
        const helper = new VertexNormalsHelper(object, 0.08, 0x22aacc);

        scene.add(helper);
        helpers.push(helper);
      }
    });

    helpersRef.current = helpers;

    return () => {
      helpers.forEach((helper) => {
        helper.removeFromParent();
        helper.geometry.dispose();
        helper.material.dispose();
      });

      helpersRef.current = [];
    };
  }, [model, settings.topology, settings.normals, scene]);

  useFrame(() => {
    helpersRef.current.forEach((helper) => {
      if (helper instanceof VertexNormalsHelper) {
        helper.update();
      }
    });
  });

  return null;
}

/* =========================================
   MAIN 3D SCENE
========================================= */


function AuthenticatedScene(props) {
  const { url } = props;

  const [loaded, setLoaded] = useState(null);
  const [failure, setFailure] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    let blobUrl = null;
    let active = true;

    setLoaded(null);
    setFailure(null);

    async function load() {
      try {
        const target = new URL(
          url,
          window.location.origin
        );

        const protectedModel =
          /^\/api\/jobs\/[^/]+\/download\/glb\/?$/
            .test(target.pathname) &&
          (
            target.origin === window.location.origin ||
            ["localhost", "127.0.0.1"].includes(
              target.hostname
            )
          );

        if (!protectedModel) {
          if (active) setLoaded({ source: url, value: url });
          return;
        }

        const token =
          localStorage.getItem("morphixToken") ||
          sessionStorage.getItem("morphixToken");

        if (!token) {
          throw new Error("Please log in again.");
        }

        const response = await fetch(
          target.pathname + target.search,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            credentials: "same-origin",
            signal: controller.signal,
            redirect: "error",
          }
        );

        if (!response.ok) {
          throw new Error(
            `Model download failed: HTTP ${response.status}`
          );
        }

        const buffer = await response.arrayBuffer();

        const signature = new TextDecoder().decode(
          buffer.slice(0, 4)
        );

        if (signature !== "glTF") {
          throw new Error("Invalid GLB response.");
        }

        if (!active) return;

        blobUrl = URL.createObjectURL(
          new Blob([buffer], {
            type: "model/gltf-binary",
          })
        );

        console.log(
          "[MorphiX] Model loaded:",
          buffer.byteLength,
          "bytes"
        );

        setLoaded({ source: url, value: blobUrl });

      } catch (error) {
        if (active && error.name !== "AbortError") {
          setFailure({ source: url, message: error.message });
          console.error("[MorphiX]", error);
        }
      }
    }

    if (url) load();

    return () => {
      active = false;
      controller.abort();

      if (blobUrl) {
        useGLTF.clear(blobUrl);
        URL.revokeObjectURL(blobUrl);
      }
    };
  }, [url]);

  if (failure?.source === url) {
    return (
      <Html center>
        <div style={{
          background: "#191510",
          color: "#f5f0e8",
          padding: "24px",
          border: "1px solid #c8a97e",
          borderRadius: "14px",
          minWidth: "260px",
          textAlign: "center"
        }}>
          <h3>Model loading failed</h3>
          <p>{failure.message}</p>
        </div>
      </Html>
    );
  }

  if (!loaded || loaded.source !== url) {
    return (
      <Html center>
        <div style={{
          background: "#191510",
          color: "#d8bd91",
          padding: "20px 30px",
          borderRadius: "12px",
          whiteSpace: "nowrap"
        }}>
          Loading 3D model...
        </div>
      </Html>
    );
  }

  return <Scene {...props} url={loaded.value} />;
}

function Scene({
  url,
  settings,
  command,
  objectRef,
  onInfo,
  onPick,
  points,
  selected,
  setSelected,
  onSceneReady,
  onSceneFrame,
  sceneLayers,
}) {
  const { scene } = useGLTF(url, true, true, (loader) => {
    const token = getToken();

    const target = new URL(url, window.location.href);

    const isProtectedModel =
      target.origin === window.location.origin &&
      target.pathname.startsWith("/api/");

    loader.setWithCredentials(isProtectedModel);

    loader.setRequestHeader(
      isProtectedModel && token
        ? { Authorization: `Bearer ${token}` }
        : {}
    );
  });

  const group = useRef();
  const controls = useRef();
  const boundsHelper = useRef();

  const { camera, gl } = useThree();

  const copy = useMemo(() => {
    const model = clone(scene);

    model.traverse((object) => {
      if (!object.isMesh) return;

      object.castShadow = true;
      object.receiveShadow = true;

      object.material = Array.isArray(object.material)
        ? object.material.map((material) => material.clone())
        : object.material.clone();

      // MorphiX balanced material rendering
      const surfaceMaterials = Array.isArray(object.material)
        ? object.material
        : [object.material];

      surfaceMaterials.forEach((material) => {
        if (material.isMeshStandardMaterial ||
            material.isMeshPhysicalMaterial) {

          material.metalness = 0.05;
          material.roughness = 0.65;

          material.metalnessMap = null;
          material.roughnessMap = null;

          material.envMapIntensity = 0.35;

          if (object.geometry.attributes.color) {
            material.vertexColors = true;
            material.color.set(0xffffff);
            material.metalness = 0.02;
            material.roughness = 0.70;
            material.envMapIntensity = 0.30;
          }

          material.needsUpdate = true;
        }
      });

    });

    return model;
  }, [scene]);

  const original = useMemo(() => {
    const objects = [];

    copy.traverse((object) => {
      if (!object.isMesh) return;

      objects.push({
        object,
        position: object.position.clone(),

        materials: (Array.isArray(object.material)
          ? object.material
          : [object.material]
        ).map((material) => ({
          material,
          color: material.color?.clone(),
          emissive: material.emissive?.clone(),
          opacity: material.opacity,
          transparent: material.transparent,
          wireframe: material.wireframe,
        })),
      });
    });

    return objects;
  }, [copy]);

  /* Enable cross-section clipping */

  useEffect(() => {
    gl.localClippingEnabled = true;

    return () => {
      gl.localClippingEnabled = false;
    };
  }, [gl]);

  /* Read actual model information */

  useEffect(() => {
    objectRef.current = copy;

    onInfo(inspectModel(copy));

    return () => {
      objectRef.current = null;
    };
  }, [copy]);

  /* Exploded view */

  useEffect(() => {
    original.forEach(({ object, position }) => {
      object.position.copy(position);

      if (original.length > 1) {
        const direction = position.clone().normalize();

        object.position.add(direction.multiplyScalar(settings.explode));
      }
    });
  }, [original, settings.explode]);

  /* Materials and visualization */

  useEffect(() => {
    original.forEach(({ object, materials }) => {
      object.visible = !settings.isolate || !selected || object === selected;

      materials.forEach(
        ({ material, color, emissive, opacity, transparent, wireframe }) => {
          material.wireframe = settings.mode === "wireframe" || wireframe;

          material.transparent = settings.mode === "xray" || transparent;

          material.opacity = settings.mode === "xray" ? 0.25 : opacity;

          material.clippingPlanes =
            settings.mode === "section"
              ? [new Plane(new Vector3(1, 0, 0), settings.section)]
              : [];

          if (material.color && color) {
            material.color.copy(
              settings.color ? new Color(settings.color) : color,
            );
          }

          if (material.emissive && emissive) {
            material.emissive.copy(emissive);

            if (object === selected) {
              material.emissive.set(0x594526);
            }
          }

          material.needsUpdate = true;
        },
      );
    });
  }, [
    original,
    settings.mode,
    settings.color,
    settings.section,
    settings.isolate,
    selected,
  ]);

  /* Camera and gesture commands */

  useEffect(() => {
    if (!command || !controls.current) return;

    const orbit = controls.current;
    const target = orbit.target;

    const offset = camera.position.clone().sub(target);

    if (command.type === "zoom") {
      if (camera.isOrthographicCamera) {
        camera.zoom = Math.max(
          0.01,
          Math.min(5000, camera.zoom / command.value),
        );

        camera.updateProjectionMatrix();
      } else {
        camera.position.copy(
          target.clone().add(offset.multiplyScalar(command.value)),
        );
      }
    }

    if (command.type === "rotate") {
      offset.applyAxisAngle(new Vector3(0, 1, 0), command.value);

      camera.position.copy(target.clone().add(offset));
    }

    if (command.type === "preset") {
      const directions = {
        front: [0, 0, 1],
        back: [0, 0, -1],
        left: [-1, 0, 0],
        right: [1, 0, 0],
        top: [0, 1, 0.001],
        bottom: [0, -1, 0.001],
        perspective: [1, 0.7, 1],
      };

      const direction = directions[command.value];

      if (direction) {
        camera.position.copy(
          target
            .clone()
            .add(
              new Vector3(...direction)
                .normalize()
                .multiplyScalar(offset.length()),
            ),
        );
      }
    }

    if (command.type === "move" && selected) {
      selected.position.add(new Vector3(...command.value));
    }

    orbit.update();
  }, [command, camera]);

  /* Automatic rotation and bounds */

  useFrame((_, delta) => {
    if (settings.rotate && group.current) {
      group.current.rotation.y += delta * 0.45;
    }

    boundsHelper.current?.update();
  });

  return (
    <>
      <Bounds fit clip margin={1.25}>
        <group ref={group}>
          <Center>
            <primitive
              object={copy}
              dispose={null}
              onClick={(event) => {
                event.stopPropagation();

                if (!event.object.isMesh) return;

                setSelected(event.object);
                onPick(event.point.toArray());
              }}
            />
          </Center>
        </group>
      </Bounds>

      {settings.box && <boxHelper ref={boundsHelper} args={[copy, 0xff6508]} />}

      {selected && settings.transform !== "none" && (
        <TransformControls
          object={selected}
          mode={settings.transform}
          onMouseDown={() => {
            if (controls.current) {
              controls.current.enabled = false;
            }
          }}
          onMouseUp={() => {
            if (controls.current) {
              controls.current.enabled = true;
            }
          }}
        />
      )}

      {points.length === 2 && (
        <Line points={points} color="#ff6508" lineWidth={3} />
      )}

      <InspectionHelpers model={copy} settings={settings} />

      {/* Shared Scene Bridge */}
      <SceneBridge model={copy} onReady={onSceneReady} onFrame={onSceneFrame} />

      {sceneLayers}

      <OrbitControls
        ref={controls}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        enablePan
        enableZoom
        enableRotate
        minDistance={0.01}
        maxDistance={1000}
      />
    </>
  );
}

/* =========================================
   DEFAULT VIEWER SETTINGS
========================================= */

const initialSettings = {
  mode: "texture",
  rotate: false,
  light: 2,
  color: "",
  section: 0,
  explode: 0,
  isolate: false,
  transform: "none",
  box: false,
  topology: false,
  normals: false,
  orthographic: false,
};

/* =========================================
   MAIN VIEWER COMPONENT
========================================= */

export default function ModelViewer({
  initialModule = "viewer",
  modelUrl: externalModelUrl,
  gestureEnabled = false,
  voiceEnabled = false,
  onError,
  onGenerate,
  onDownload,
  onModelInfoChange,
}) {
  const [localModelUrl, setLocalModelUrl] = useState(null);
  const [localModelName, setLocalModelName] = useState("");

  const modelUrl = localModelUrl || externalModelUrl;

  useEffect(() => {
    return () => {
      if (localModelUrl) {
        URL.revokeObjectURL(localModelUrl);
      }
    };
  }, [localModelUrl]);

  useEffect(() => {
    setLocalModelUrl(null);
    setLocalModelName("");
  }, [externalModelUrl]);

  function handleLocalUpload(file) {
    if (!file) return;

    const extension = file.name.split(".").pop().toLowerCase();

    if (!["glb", "gltf"].includes(extension)) {
      setMessage("Please upload a GLB or GLTF model.");
      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      setMessage("Maximum model size is 100 MB.");
      return;
    }

    setLocalModelName(file.name);
    setLocalModelUrl(URL.createObjectURL(file));
    setMessage("");
  }

  const [settings, setSettings] = useState(initialSettings);
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);

  const [command, setCommand] = useState(null);
  const [info, setInfo] = useState(null);
  const [selected, setSelected] = useState(null);

  const [points, setPoints] = useState([]);
  const [measure, setMeasure] = useState(false);

  const [reset, setReset] = useState(0);
  const [message, setMessage] = useState("");

  const [gesture, setGesture] = useState(gestureEnabled);

  const [voice, setVoice] = useState(voiceEnabled);

  const [sceneContext, setSceneContext] = useState(null);

 const [activeModule, setActiveModule] =
  useState(initialModule);

  const [workspacePreferences, setWorkspacePreferences] = useState({
    theme: "dark",
    performance: false,
    inspectorOpen: true,
    animatedBackground: true,
    backgroundQuality: "balanced",
    showHud: true,
  });

  const performanceProfile = workspacePreferences.performance
    ? PERFORMANCE_PROFILES.performance
    : PERFORMANCE_PROFILES.balanced;

 const [modules, setModules] = useState({
  ...DEFAULT_MODULE_STATE,
  editing: initialModule === "editing",
});

  const [grabSettings, setGrabSettings] = useState({
    ...DEFAULT_GRAB_SETTINGS,
  });

  const [drawingSettings, setDrawingSettings] = useState({
    ...DEFAULT_DRAWING_SETTINGS,
  });

  const [drawingDisplay, setDrawingDisplay] = useState({
    ...DEFAULT_DISPLAY_SETTINGS,
  });

  const [editingSettings, setEditingSettings] = useState({
    ...DEFAULT_EDITING_SETTINGS,
  });

  const [selectedStrokeId, setSelectedStrokeId] = useState(null);

  function toggleModule(name) {
    setModules((previous) => ({
      ...previous,
      [name]: !previous[name],
    }));
  }

  const model = sceneContext?.model ?? null;
  const camera = sceneContext?.camera ?? null;
  const orbitControls = sceneContext?.controls ?? null;

  const editing = useModelEditing({
    model,
    enabled: modules.editing,
    settings: editingSettings,
    onSelect: (_, object) => {
      setSelected(object ?? null);
    },
  });

  const grab = useVirtualGrab({
    model,
    camera,
    controls: orbitControls,
    enabled: gesture && modules.grab,
    settings: grabSettings,
    onSelect: (_, object) => {
      setSelected(object ?? null);
    },
  });

  const drawing = useAirDrawing({
    model,
    camera,
    controls: orbitControls,
    enabled: gesture && modules.drawing,
    settings: drawingSettings,
  });

  const lighting = useStudioLighting();

  const sceneHistory = useSceneHistory({
    projectId: `morphix:${modelUrl || "untitled"}`,
    assetId: modelUrl || "model",

    model,
    camera,
    controls: orbitControls,

    lighting: lighting.settings,
    annotations: drawing.strokes,
    viewerSettings: settings,
    selectedObject: selected,

    author: "Designer",

    settings: {
      enabled: true,
      autoSave: true,
      autoSaveInterval: 60,
      maxVersions: 30,
      maxUndoSteps: 50,
      persistLocally: true,
      includeCamera: true,
      includeLighting: true,
      includeMaterials: true,
      includeAnnotations: true,
    },

    onRestoreLighting: (savedLighting) => {
      lighting.updateSettings(savedLighting);
    },

    onRestoreViewerSettings: (savedSettings) => {
      setSettings((previous) => ({
        ...previous,
        ...savedSettings,
      }));
    },

    onRestoreAnnotations: async (savedAnnotations) => {
      const file = new File(
        [
          JSON.stringify({
            format: "morphix-annotations",
            version: 1,
            coordinateSpace: "world",
            strokes: savedAnnotations,
          }),
        ],
        "restored-annotations.json",
        { type: "application/json" },
      );

      const result = await drawing.importDrawing(file);

      return result.success;
    },

    onRestoreSelection: (object) => {
      setSelected(object);

      if (object) {
        editing.selectObject(object);
      } else {
        editing.deselectObject();
      }
    },

    onVersionRestored: () => {
      editing.refreshComponents();
      editing.refreshSelection();

      if (model) {
        const updatedInfo = inspectModel(model);

        setInfo(updatedInfo);
        onModelInfoChange?.(updatedInfo);
      }

      setMessage("Scene version restored. Check history for warnings.");
    },
  });

  const [remoteSelections, setRemoteSelections] = useState({});
  const [remotePointers, setRemotePointers] = useState({});

  const collaboration = useCollaboration({
    enabled: modules.collaboration,

    onRemoteCamera: (payload) => {
      if (!camera || !orbitControls) return;

      if (applyRemoteCamera(camera, orbitControls, payload)) {
        lastCameraSignature.current = JSON.stringify(
          serializeRemoteCamera(camera, orbitControls),
        );
      }
    },

    onRemoteTransform: (payload) => {
      if (!model) return;

      applyRemoteTransform(model, payload);
      editing.refreshSelection();
    },

    onRemoteSelection: (payload, metadata) => {
      if (!metadata?.senderId) return;

      setRemoteSelections((previous) => ({
        ...previous,
        [metadata.senderId]: {
          objectId: payload.objectId,
          objectName: payload.objectName,
        },
      }));
    },

    onRemoteLighting: (payload) => {
      if (payload.settings) {
        lighting.updateSettings(payload.settings);
      }
    },
  });

  useEffect(() => {
    if (!model) return;

    assignCollaborationIds(model, "morphix-model");
  }, [model]);

  useEffect(() => {
    if (!collaboration.isConnected) {
      setRemoteSelections({});
      setRemotePointers({});
    }
  }, [collaboration.isConnected]);

  const [environmentStatus, setEnvironmentStatus] = useState("idle");

  const [environmentError, setEnvironmentError] = useState(null);

  function handleEnvironmentReady() {
    setEnvironmentStatus("ready");
    setEnvironmentError(null);
  }

  function handleEnvironmentError(error) {
    setEnvironmentStatus("error");

    setEnvironmentError(error?.message || String(error));
  }

  const lastCameraSync = useRef(0);
  const lastCameraSignature = useRef("");

  function handleSceneFrame(_, delta) {
    grab.updateFrame(delta);

    if (
      !collaboration.isConnected ||
      !camera ||
      !orbitControls ||
      collaboration.isApplyingRemoteUpdate()
    ) {
      return;
    }

    const now = performance.now();

    if (now - lastCameraSync.current < 150) {
      return;
    }

    lastCameraSync.current = now;

    const cameraState = serializeRemoteCamera(camera, orbitControls);

    const signature = JSON.stringify(cameraState);

    if (signature !== lastCameraSignature.current) {
      lastCameraSignature.current = signature;

      collaboration.syncCamera(cameraState);
    }
  }

  const objectRef = useRef();
  const wrapperRef = useRef();

  const lastGesture = useRef({
    g: "",
    t: 0,
    p: null,
  });

  useEffect(() => {
    setGesture(gestureEnabled);
  }, [gestureEnabled]);

  useEffect(() => {
    setVoice(voiceEnabled);
  }, [voiceEnabled]);

  useEffect(() => {
    setSelected(null);
    setPoints([]);
    setInfo(null);
    setCommand(null);
  }, [modelUrl]);

  /* Settings history */

  function change(key, value) {
    setPast((previous) => [...previous, settings].slice(-40));

    setFuture([]);

    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function undo() {
    if (!past.length) return;

    setFuture((previous) => [settings, ...previous]);

    setSettings(past.at(-1));

    setPast((previous) => previous.slice(0, -1));
  }

  function redo() {
    if (!future.length) return;

    setPast((previous) => [...previous, settings]);

    setSettings(future[0]);

    setFuture((previous) => previous.slice(1));
  }

  function sendCommand(type, value) {
    setCommand({ type, value });
  }

  function resetView() {
    grab.cancelGrab();
    drawing.finishStroke();
    drawing.hideLaser();

    setSelected(null);
    editing.deselectObject();
    setPoints([]);
    setCommand(null);

    setSettings((previous) => ({
      ...previous,
      rotate: false,
    }));

    if (orbitControls) {
      orbitControls.reset();
      orbitControls.update();
    }

    sceneContext?.invalidate?.();
  }

  async function fullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await wrapperRef.current?.requestFullscreen();
      }
    } catch (error) {
      setMessage(error.message);
    }
  }

  /* =========================================
     EXPORT MODEL
  ========================================= */

  async function download(format) {
    if (!objectRef.current) {
      setMessage("No model loaded.");
      return false;
    }

    const detached = [];

    objectRef.current.traverse((object) => {
      if (object.userData.inspectionHelper) {
        detached.push([object, object.parent]);
      }
    });

    detached.forEach(([object]) => object.removeFromParent());

    try {
      let data;

      if (format === "glb") {
        data = await new GLTFExporter().parseAsync(objectRef.current, {
          binary: true,
        });
      } else if (format === "stl") {
        data = new STLExporter().parse(objectRef.current);
      } else {
        data = new OBJExporter().parse(objectRef.current);
      }

      const url = URL.createObjectURL(new Blob([data]));

      const link = document.createElement("a");

      link.href = url;
      link.download = `morphix.${format}`;
      link.click();

      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);

      setMessage(`${format.toUpperCase()} export created.`);
      return true;
    } catch (error) {
      setMessage(error.message);
      onError?.(error);
      return false;
    } finally {
      detached.forEach(([object, parent]) => {
        parent.add(object);
      });
    }
  }

  /* =========================================
     VOICE COMMANDS
  ========================================= */

  function voiceCommand(text) {
    const normalized = String(text).trim().toLowerCase();

    const actions = {
      "rotate left": () => sendCommand("rotate", 0.3),

      "rotate right": () => sendCommand("rotate", -0.3),

      "zoom in": () => sendCommand("zoom", 0.8),

      "zoom out": () => sendCommand("zoom", 1.25),

      "reset view": resetView,

      "show wireframe": () => change("mode", "wireframe"),

      "show texture": () => change("mode", "texture"),

      "enable x-ray": () => change("mode", "xray"),

      "show topology": () => change("topology", true),

      "show normals": () => change("normals", true),

      "show bounding box": () => change("box", true),

      "stop rotation": () => change("rotate", false),

      "start rotation": () => change("rotate", true),

      "generate model": () => {
        if (onGenerate) {
          onGenerate();
        } else {
          setMessage("Generation is not connected.");
        }
      },

      "download glb": () => download("glb"),
      "download obj": () => download("obj"),
      "download stl": () => download("stl"),

      undo,
      redo,

      "show dimensions": () =>
        setMessage(
          info
            ? (Array.isArray(info.dimensions)
                ? info.dimensions
                : Object.values(info.dimensions || {})
              )
                .map((n) => Number(n).toFixed(3))
                .join(" × ") + " model units"
            : "No model loaded.",
        ),

      "inspect model": () =>
        setMessage(
          info
            ? `${info.meshes} meshes, ${info.vertices} vertices and ${info.triangles} triangles`
            : "No model loaded.",
        ),
    };

    if (actions[normalized]) {
      return actions[normalized]();
    } else {
      setMessage(`Unsupported command: ${normalized}`);
      return false;
    }
  }

  /* =========================================
     HAND GESTURE INTEGRATION
  ========================================= */

  function handleGesture(g, p, metadata = {}) {
    if (modules.grab && gesture) {
      const handled = grab.handleGesture(g, p, metadata, selected);

      if (handled || grab.isGrabbing) return;
    }

    if (modules.drawing && gesture) {
      const handled = drawing.handleGesture(g, p, metadata);

      if (handled || drawing.isDrawing) return;
    }

    const now = performance.now();
    const previous = lastGesture.current;

    if (g === "none") {
      lastGesture.current = {
        g,
        t: now,
        p: null,
      };

      return;
    }

    if (g === "palm" && now - previous.t > 120) {
      sendCommand("rotate", 0.09);
    } else if (
      g === "pinch" &&
      p?.[8] &&
      p?.[4] &&
      previous.p?.[8] &&
      previous.p?.[4] &&
      now - previous.t > 120
    ) {
      if (settings.transform === "translate" && selected) {
        sendCommand("move", [
          (p[8].x - previous.p[8].x) * -2,
          (p[8].y - previous.p[8].y) * -2,
          0,
        ]);
      } else {
        const currentDistance = Math.hypot(p[4].x - p[8].x, p[4].y - p[8].y);

        const previousDistance = Math.hypot(
          previous.p[4].x - previous.p[8].x,
          previous.p[4].y - previous.p[8].y,
        );

        sendCommand(
          "zoom",
          Math.max(
            0.85,
            Math.min(1.15, 1 + (currentDistance - previousDistance) * 4),
          ),
        );
      }
    } else if (g !== previous.g) {
      if (g === "two") {
        change("mode", settings.mode === "wireframe" ? "texture" : "wireframe");
      }

      if (g === "thumb") {
        resetView();
      }

      if (g === "fist") {
        change("rotate", false);
      }
    }

    if (now - previous.t > 120 || g !== previous.g) {
      lastGesture.current = {
        g,
        t: now,
        p,
      };
    }
  }

  /* Component selection */

  function selectComponent(index) {
    const meshes = [];

    objectRef.current?.traverse((object) => {
      if (object.isMesh) {
        meshes.push(object);
      }
    });

    const object = meshes[index] || null;
    setSelected(object);
    if (object) editing.selectObject(object);
    else editing.deselectObject();
  }

  const distance =
    points.length === 2
      ? new Vector3(...points[0])
          .distanceTo(new Vector3(...points[1]))
          .toFixed(3)
      : null;

  /* =========================================
     VIEWER INTERFACE
  ========================================= */

  function handleViewportAction(action) {
    switch (action) {
      case "select":
        change("transform", "none");
        break;

      case "rotate":
        change("rotate", !settings.rotate);
        break;

      case "wireframe":
        change("mode", settings.mode === "wireframe" ? "texture" : "wireframe");
        break;

      case "reset":
        resetView();
        break;

      case "screenshot": {
        const canvas = sceneContext?.gl?.domElement;

        if (!canvas) {
          setMessage("No active viewport.");
          return;
        }

        try {
          const link = document.createElement("a");

          link.download = `morphix-${Date.now()}.png`;
          link.href = canvas.toDataURL("image/png");
          link.click();

          setMessage("Viewport screenshot created.");
        } catch (error) {
          setMessage(error.message);
        }

        break;
      }

      default:
        break;
    }
  }

  const viewport = modelUrl ? (
    <div
      className="mx2-canvas"
      style={{ position: "relative" }}
      onPointerMove={(event) => {
        if (!collaboration.isConnected) return;

        const rect = event.currentTarget.getBoundingClientRect();

        if (!rect.width || !rect.height) return;

        collaboration.syncCursor(
          (event.clientX - rect.left) / rect.width,
          (event.clientY - rect.top) / rect.height,
          true,
        );
      }}
      onPointerLeave={() => {
        if (collaboration.isConnected) {
          collaboration.syncCursor(0, 0, false);
        }
      }}
    >
      <RemoteCursorOverlay
        enabled={modules.collaboration}
        connected={collaboration.isConnected}
        remoteCursors={collaboration.remoteCursors}
        participants={collaboration.participants}
        localUserId={collaboration.localUser?.id}
        showLabels={true}
        showParticipantCount={true}
      />

      <Boundary key={String(modelUrl) + reset} onError={onError}>
        <Canvas
          key={reset}
          shadows={
            performanceProfile.shadows && lighting.settings.shadowsEnabled
          }
          camera={{
            position: [4, 3, 5],
            fov: 25,
            near: 0.01,
            far: 1000,
          }}
          dpr={performanceProfile.dpr}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
            preserveDrawingBuffer: true,
          }}
        >
            <color
  attach="background"
  args={[
    workspacePreferences.theme === "light"
      ? "#f5f0e8"
      : "#191510"
  ]}
/>
          {settings.orthographic ? (
            <OrthographicCamera makeDefault position={[4, 3, 5]} zoom={100} />
          ) : (
            <PerspectiveCamera makeDefault position={[4, 3, 5]} fov={45} />
          )}

          <Suspense fallback={
      <Html center>
        <div style={{
          background: "#191510",
          color: "#d8bd91",
          padding: "20px",
          borderRadius: "12px",
          whiteSpace: "nowrap"
        }}>
          Rendering 3D model...
        </div>
      </Html>
    }>
            {modelUrl ? (
              <AuthenticatedScene
                url={modelUrl}
                settings={settings}
                command={command}
                objectRef={objectRef}
                onInfo={(data) => {
                  setInfo(data);
                  onModelInfoChange?.(data);
                }}
                onPick={(point) => {
                  if (measure) {
                    setPoints((previous) =>
                      previous.length === 1 ? [previous[0], point] : [point],
                    );
                  }
                }}
                points={points}
                selected={selected}
                setSelected={(object) => {
                  setSelected(object);

                  if (object) {
                    editing.selectObject(object);
                  } else {
                    editing.deselectObject();
                  }

                  if (
                    collaboration.isConnected &&
                    !collaboration.isApplyingRemoteUpdate()
                  ) {
                    collaboration.syncSelection(
                      object
                        ? object.userData.collaborationId || object.uuid
                        : null,
                      object?.name || "",
                    );
                  }
                }}
                onSceneReady={setSceneContext}
                onSceneFrame={handleSceneFrame}
                sceneLayers={
                  <>
                    <StudioLightingLayer
                      settings={lighting.settings}
                      model={model}
                      target={[0, 0, 0]}
                      shadowRange={10}
                      onEnvironmentReady={handleEnvironmentReady}
                      onEnvironmentError={handleEnvironmentError}
                    />

                    <AirDrawingLayer
                      enabled={true}
                      {...drawingDisplay}
                      strokes={drawing.strokes}
                      currentStroke={drawing.currentStroke}
                      laser={drawing.laser}
                      selectedStrokeId={selectedStrokeId}
                    />

                    <RemoteInteractionLayer
                      enabled={modules.collaboration}
                      connected={collaboration.isConnected}
                      model={model}
                      participants={collaboration.participants}
                      remoteSelections={remoteSelections}
                      remotePointers={remotePointers}
                      localUserId={collaboration.localUser?.id}
                      settings={{
                        showCursors: true,
                        showSelections: true,
                        showLabels: true,
                        showSpatialPointers: true,
                        showGlow: true,
                        smoothing: 12,
                        pointerSize: 0.045,
                      }}
                    />
                  </>
                }
              />
            ) : (
              null
            )}
          </Suspense>
        </Canvas>
      </Boundary>
    </div>
  ) : null;

  const workspacePanels = {
    viewer: (
      <div className="mx-premium-viewer-panel">
        <div className="mx2-toolbar">
          <button onClick={() => change("rotate", !settings.rotate)}>
            {settings.rotate ? "Pause" : "Rotate"}
          </button>

          <button onClick={resetView}>Reset</button>

          <button
            className="mx2-save-version"
            disabled={!model || !sceneHistory.enabled}
            onClick={() => sceneHistory.saveVersion()}
          >
            <span className="mx2-save-indicator" />
            Save Version
          </button>

          <button onClick={fullscreen}>Fullscreen</button>

          <select
            aria-label="Visualization mode"
            value={settings.mode}
            onChange={(event) => change("mode", event.target.value)}
          >
            <option value="texture">Textured</option>
            <option value="wireframe">Wireframe</option>
            <option value="xray">X-Ray</option>
            <option value="section">Section View</option>
          </select>

          <select
            aria-label="Camera preset"
            defaultValue="perspective"
            onChange={(event) => sendCommand("preset", event.target.value)}
          >
            <option value="perspective">Perspective</option>
            <option value="front">Front</option>
            <option value="back">Back</option>
            <option value="left">Left</option>
            <option value="right">Right</option>
            <option value="top">Top</option>
            <option value="bottom">Bottom</option>
          </select>

          <select
            aria-label="Transform mode"
            value={settings.transform}
            onChange={(event) => change("transform", event.target.value)}
          >
            <option value="none">Select</option>
            <option value="translate">Move</option>
            <option value="rotate">Rotate Object</option>
            <option value="scale">Scale</option>
          </select>

          <button
            aria-pressed={settings.isolate}
            onClick={() => change("isolate", !settings.isolate)}
          >
            Isolate
          </button>

          <button
            aria-pressed={settings.topology}
            onClick={() => change("topology", !settings.topology)}
          >
            Topology
          </button>

          <button
            aria-pressed={settings.normals}
            onClick={() => change("normals", !settings.normals)}
          >
            Normals
          </button>

          <button
            aria-pressed={settings.orthographic}
            onClick={() => {
              change("orthographic", !settings.orthographic);

              resetView();
            }}
          >
            {settings.orthographic ? "Orthographic" : "Perspective"}
          </button>

          <button
            aria-pressed={settings.box}
            onClick={() => change("box", !settings.box)}
          >
            Bounding Box
          </button>

          <button
            aria-pressed={measure}
            onClick={() => {
              setMeasure(!measure);
              setPoints([]);
            }}
          >
            {measure ? "Stop Measure" : "Measure"}
          </button>

          <button onClick={undo} disabled={!past.length}>
            Undo Style
          </button>

          <button onClick={redo} disabled={!future.length}>
            Redo Style
          </button>
        </div>
        <aside className="mx2-properties">
          <h3>Model Properties</h3>

          <button aria-pressed={gesture} onClick={() => setGesture(!gesture)}>
            Camera {gesture ? "ON" : "OFF"}
          </button>

          <button aria-pressed={voice} onClick={() => setVoice(!voice)}>
            Microphone {voice ? "ON" : "OFF"}
          </button>

          <h3>Export Model</h3>

          {["glb", "obj", "stl"].map((format) => (
            <button key={format} onClick={() => download(format)}>
              Download {format.toUpperCase()}
            </button>
          ))}

          <h3>Lighting & Materials</h3>

          <label>
            Model Color
            <input
              type="color"
              value={settings.color || "#ffffff"}
              onChange={(event) => change("color", event.target.value)}
            />
          </label>

          <button onClick={() => change("color", "")}>
            Restore Original Color
          </button>

          <label>
            Exploded View
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              value={settings.explode}
              onChange={(event) =>
                change("explode", Number(event.target.value))
              }
            />
          </label>

          {settings.mode === "section" && (
            <label>
              Cross Section
              <input
                type="range"
                min="-2"
                max="2"
                step="0.05"
                value={settings.section}
                onChange={(event) =>
                  change("section", Number(event.target.value))
                }
              />
            </label>
          )}
        </aside>
      </div>
    ),
    inspection: (
      <div className="mx-premium-viewer-panel">
        <aside className="mx2-hierarchy">
          <h3>Scene Hierarchy</h3>

          {info?.components?.map((name, index) => (
            <button
              key={index}
              title={name}
              aria-pressed={
                !!selected && (selected.name || selected.uuid) === name
              }
              onClick={() => selectComponent(index)}
            >
              {name.length > 24 ? name.slice(0, 24) + "..." : name}
            </button>
          ))}

          <button onClick={() => setSelected(null)}>Clear Selection</button>

          <h3>Selected Object</h3>

          <small>
            {selected ? selected.name || selected.uuid : "No object selected"}
          </small>
        </aside>
        <div className="mx-panel-section">
          <h3>Geometry inspection</h3>
          {[
            ["box", "Bounding box"],
            ["topology", "Topology"],
            ["normals", "Normals"],
          ].map(([key, label]) => (
            <button
              key={formatGeometryLabel(key)}
              aria-pressed={settings[key]}
              onClick={() => change(key, !settings[key])}
            >
              {label}
            </button>
          ))}
          <button
            aria-pressed={measure}
            onClick={() => {
              setMeasure(!measure);
              setPoints([]);
            }}
          >
            Measure
          </button>
          {measure && (
            <p>
              {points.length === 0
                ? "Select first point"
                : points.length === 1
                  ? "Select second point"
                  : `${distance} model units`}
            </p>
          )}
          {Object.entries(info || {})
            .filter(([key]) => key !== "components")
            .map(([key, value]) => (
              <div key={key}>
                <small>{key}: </small>
                <strong>
                  {formatGeometryValue(value)}
                </strong>
              </div>
            ))}
        </div>
      </div>
    ),
    gesture: (
      <HandGestureController
        enabled={gesture}
        onGesture={handleGesture}
        onToggle={() => setGesture((previous) => !previous)}
      />
    ),
    voice: (
      <VoiceController
        enabled={voice}
        onCommand={voiceCommand}
        onToggle={() => setVoice((previous) => !previous)}
      />
    ),
    grab: (
      <VirtualGrabController
        enabled={modules.grab}
        onToggle={() => {
          if (!modules.grab) {
            drawing.finishStroke();
            drawing.hideLaser();
            setGesture(true);
            setSettings((previous) => ({
              ...previous,
              rotate: false,
              transform: "none",
            }));
          } else {
            grab.cancelGrab();
          }

          setModules((previous) => ({
            ...previous,
            grab: !previous.grab,
            drawing: false,
          }));
        }}
        grabState={grab}
        settings={grabSettings}
        onSettingsChange={setGrabSettings}
        onDrop={grab.dropGrab}
        onCancel={grab.cancelGrab}
        onResetStatistics={grab.resetStatistics}
      />
    ),
    drawing: (
      <AirDrawingController
        enabled={modules.drawing}
        onToggle={() => {
          if (!modules.drawing) {
            grab.cancelGrab();
            setGesture(true);
            setSettings((previous) => ({
              ...previous,
              rotate: false,
              transform: "none",
            }));
          } else {
            drawing.finishStroke();
            drawing.hideLaser();
          }

          setModules((previous) => ({
            ...previous,
            drawing: !previous.drawing,
            grab: false,
          }));
        }}
        settings={drawingSettings}
        onSettingsChange={setDrawingSettings}
        drawing={drawing}
        displaySettings={drawingDisplay}
        onDisplaySettingsChange={setDrawingDisplay}
        selectedStrokeId={selectedStrokeId}
        onSelectStroke={setSelectedStrokeId}
      />
    ),
    editing: (
      <ModelEditingController
        enabled={modules.editing}
        onToggle={() => toggleModule("editing")}
        editing={editing}
        settings={editingSettings}
        onSettingsChange={setEditingSettings}
      />
    ),
    lighting: (
      <StudioLightingController
        engine={lighting}
        environmentStatus={environmentStatus}
        environmentError={environmentError}
      />
    ),
    collaboration: (
      <CollaborationController
        enabled={modules.collaboration}
        onToggle={() => {
          if (modules.collaboration) {
            collaboration.leaveRoom();
          }

          toggleModule("collaboration");
        }}
        collaboration={collaboration}
      />
    ),
    history: (
      <SceneHistoryController
        history={sceneHistory}
        modelReady={Boolean(model)}
        onToggle={() => {
          sceneHistory.updateSettings({
            enabled: !sceneHistory.enabled,
          });
        }}
      />
    ),
  };
  return (
    <div className="morphix-studio-root" ref={wrapperRef}>
      <StudioWorkspace
        projectName="MorphiX Studio"
        modelName={localModelName || (modelUrl ? "Active Model" : "")}
        modelInfo={info}
        viewport={viewport}
        panels={workspacePanels}
        controls={{
          select: settings.transform === "none",
          rotate: settings.rotate,
          wireframe: settings.mode === "wireframe",
        }}
        activeModule={activeModule}
        onModuleChange={setActiveModule}
        gestureActive={gesture}
        voiceActive={voice}
        connected={collaboration.isConnected}
        onUpload={handleLocalUpload}
        onGenerate={onGenerate}
        onDownload={download}
        onViewportAction={handleViewportAction}
        onPreferencesChange={setWorkspacePreferences}
      />
      {message && (
        <div className="mx-studio-notification" role="status">
          <span>{message}</span>
          <button
            aria-label="Dismiss notification"
            onClick={() => setMessage("")}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
function formatGeometryLabel(key) {
  return String(key)
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, char => char.toUpperCase());
}

function formatGeometryValue(value) {
  if (Array.isArray(value)) {
    return value
      .map(v => typeof v === "number" ? v.toFixed(3) : String(v))
      .join(" × ");
  }

  if (typeof value === "number") {
    return value.toLocaleString("en-US", {
      maximumFractionDigits: 3
    });
  }

  if (value !== null && typeof value === "object") {
    return JSON.stringify(value);
  }

  return String(value ?? "—");
}