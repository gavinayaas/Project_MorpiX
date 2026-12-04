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

import "./viewer.css";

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
}) {
  const { scene } = useGLTF(url);

  const group = useRef();
  const controls = useRef();
  const boundsHelper = useRef();

  const { camera, gl } = useThree();

  const copy = useMemo(() => {
    const model = clone(scene);

    model.traverse((object) => {
      if (!object.isMesh) return;

      object.material = Array.isArray(object.material)
        ? object.material.map((material) => material.clone())
        : object.material.clone();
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
              material.emissive.set(0x442200);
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
  }, [command, camera, selected]);

  /* Automatic rotation and bounds */

  useFrame((_, delta) => {
    if (settings.rotate && group.current) {
      group.current.rotation.y += delta * 0.45;
    }

    boundsHelper.current?.update();
  });

  return (
    <>
      <ambientLight intensity={settings.light * 0.65} />

      <directionalLight position={[5, 8, 5]} intensity={settings.light} />

      <directionalLight
        position={[-4, 3, -3]}
        intensity={settings.light * 0.4}
        color="#ffb078"
      />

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
  modelUrl,
  gestureEnabled = false,
  voiceEnabled = false,
  onError,
  onGenerate,
  onDownload,
  onModelInfoChange,
}) {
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
    setSelected(null);
    setPoints([]);
    setCommand(null);
    setReset((previous) => previous + 1);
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
      return;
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
    } catch (error) {
      setMessage(error.message);
      onError?.(error);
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
            ? info.dimensions.map((n) => n.toFixed(3)).join(" × ") +
                " model units"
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
      actions[normalized]();
    } else {
      setMessage(`Unsupported command: ${normalized}`);
    }
  }

  /* =========================================
     HAND GESTURE INTEGRATION
  ========================================= */

  function handleGesture(g, p) {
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

    setSelected(meshes[index] || null);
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

  return (
    <div className="mx2-viewer" ref={wrapperRef}>
      {/* TOP TOOLBAR */}

      <div className="mx2-toolbar">
        <button onClick={() => change("rotate", !settings.rotate)}>
          {settings.rotate ? "Pause" : "Rotate"}
        </button>

        <button onClick={resetView}>Reset</button>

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

      <div className="mx2-workspace">
        {/* LEFT PANEL */}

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

        {/* CENTER VIEWPORT */}

        <div className="mx2-canvas">
          <Boundary key={String(modelUrl) + reset} onError={onError}>
            <Canvas
              key={reset}
              camera={{
                position: [4, 3, 5],
                fov: 45,
              }}
              dpr={[1, 1.5]}
            >
              {settings.orthographic ? (
                <OrthographicCamera
                  makeDefault
                  position={[4, 3, 5]}
                  zoom={100}
                />
              ) : (
                <PerspectiveCamera makeDefault position={[4, 3, 5]} fov={45} />
              )}

              <Suspense fallback={<Html center>Loading 3D model...</Html>}>
                {modelUrl ? (
                  <Scene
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
                          previous.length === 1
                            ? [previous[0], point]
                            : [point],
                        );
                      }
                    }}
                    points={points}
                    selected={selected}
                    setSelected={setSelected}
                  />
                ) : (
                  <Html center>Select or import a 3D model</Html>
                )}
              </Suspense>
            </Canvas>
          </Boundary>
        </div>

        {/* RIGHT PANEL */}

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
            Light Intensity
            <input
              type="range"
              min="0"
              max="5"
              step="0.1"
              value={settings.light}
              onChange={(event) => change("light", Number(event.target.value))}
            />
          </label>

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

      {/* GESTURE AND VOICE PANEL */}

      <div className="mx2-interaction">
        <HandGestureController enabled={gesture} onGesture={handleGesture} />

        <VoiceController enabled={voice} onCommand={voiceCommand} />
      </div>

      {message && <p role="status">{message}</p>}

      {/* MEASUREMENT RESULTS */}

      {measure && (
        <div className="mx2-measurement">
          {points.length === 0
            ? "Select the first point."
            : points.length === 1
              ? "Select the second point."
              : `Distance: ${distance} model units`}
        </div>
      )}

      {/* MODEL STATISTICS */}

      {info && (
        <div className="mx2-stats">
          {Object.entries(info)
            .filter(([key]) => key !== "components")
            .map(([key, value]) => (
              <div key={key}>
                <small>{key}</small>

                <strong>
                  {Array.isArray(value)
                    ? value.map((number) => number.toFixed(3)).join(" × ")
                    : value}
                </strong>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
