import { memo, useEffect, useMemo, useRef } from "react";

import { useFrame } from "@react-three/fiber";

import { Html, Billboard, Line } from "@react-three/drei";

import { Box3, Vector3, Color, MathUtils } from "three";

import { MousePointer2, Crosshair, Users } from "lucide-react";

import "./collaboration.css";

/* =========================================
   MORPHIX — REMOTE INTERACTION ENGINE
========================================= */

const DEFAULT_COLOR = "#ff6508";

const DEFAULT_SETTINGS = {
  showCursors: true,
  showSelections: true,
  showLabels: true,
  showSpatialPointers: true,
  showGlow: true,
  smoothing: 12,
  pointerSize: 0.045,
};

const NO_RAYCAST = () => null;

/* =========================================
   UTILITIES
========================================= */

function safeColor(value) {
  if (typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)) {
    return value;
  }

  return DEFAULT_COLOR;
}

function validPosition(position) {
  return (
    Array.isArray(position) &&
    position.length === 3 &&
    position.every(Number.isFinite)
  );
}

function getInitials(name = "Designer") {
  return (
    String(name)
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "D"
  );
}

function findComponent(model, objectId) {
  if (!model || !objectId) {
    return null;
  }

  let result = null;

  model.traverse((object) => {
    if (result) return;

    if (
      object.userData?.collaborationId === objectId ||
      object.uuid === objectId
    ) {
      result = object;
    }
  });

  return result;
}

function isObjectVisible(object) {
  let current = object;

  while (current) {
    if (!current.visible) {
      return false;
    }

    current = current.parent;
  }

  return true;
}

/* =========================================
   REMOTE CURSOR OVERLAY
   Mount outside the Three.js Canvas.
========================================= */

const RemoteCursor = memo(function RemoteCursor({
  cursor,
  participant,
  showLabels = true,
}) {
  const cursorRef = useRef(null);

  const animationRef = useRef(null);

  const targetRef = useRef({
    x: cursor.x,
    y: cursor.y,
  });

  const currentRef = useRef({
    x: cursor.x,
    y: cursor.y,
  });

  const color = safeColor(participant?.color || cursor.color);

  const name = participant?.name || cursor.name || "Designer";

  useEffect(() => {
    targetRef.current = {
      x: MathUtils.clamp(cursor.x, 0, 1),
      y: MathUtils.clamp(cursor.y, 0, 1),
    };
  }, [cursor.x, cursor.y]);

  useEffect(() => {
    let previousTime = performance.now();

    const animate = (time) => {
      const delta = Math.min((time - previousTime) / 1000, 0.1);

      previousTime = time;

      const target = targetRef.current;
      const current = currentRef.current;

      const alpha = 1 - Math.exp(-18 * delta);

      current.x = MathUtils.lerp(current.x, target.x, alpha);

      current.y = MathUtils.lerp(current.y, target.y, alpha);

      if (cursorRef.current) {
        cursorRef.current.style.left = `${current.x * 100}%`;

        cursorRef.current.style.top = `${current.y * 100}%`;
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationRef.current);
    };
  }, []);

  return (
    <div
      ref={cursorRef}
      className="mxc-remote-cursor"
      style={{
        "--remote-color": color,
        left: `${currentRef.current.x * 100}%`,
        top: `${currentRef.current.y * 100}%`,
      }}
    >
      <div className="mxc-remote-cursor-pulse" />

      <div className="mxc-remote-cursor-icon">
        <MousePointer2
          size={22}
          fill={color}
          stroke="#ffffff"
          strokeWidth={1.6}
        />
      </div>

      {showLabels && (
        <div className="mxc-remote-cursor-label">
          <span className="mxc-remote-initials">{getInitials(name)}</span>

          <strong>{name}</strong>
        </div>
      )}
    </div>
  );
});

/* =========================================
   SCREEN SPACE COLLABORATION OVERLAY
========================================= */

export function RemoteCursorOverlay({
  enabled = true,
  connected = false,
  remoteCursors = {},
  participants = [],
  localUserId = null,
  showLabels = true,
  showParticipantCount = true,
}) {
  const participantMap = useMemo(
    () =>
      new Map(participants.map((participant) => [participant.id, participant])),
    [participants],
  );

  if (!enabled || !connected) {
    return null;
  }

  const cursors = Object.entries(remoteCursors).filter(([id, cursor]) => {
    return (
      id !== localUserId &&
      cursor &&
      cursor.visible !== false &&
      Number.isFinite(cursor.x) &&
      Number.isFinite(cursor.y)
    );
  });

  return (
    <div className="mxc-remote-overlay" aria-hidden="true">
      {showParticipantCount && (
        <div className="mxc-viewport-presence">
          <span className="mxc-presence-dot" />

          <Users size={14} />

          <strong>{participants.length} connected</strong>

          <span className="mxc-presence-live">LIVE</span>
        </div>
      )}

      {cursors.map(([id, cursor]) => (
        <RemoteCursor
          key={id}
          cursor={cursor}
          participant={participantMap.get(id)}
          showLabels={showLabels}
        />
      ))}
    </div>
  );
}

/* =========================================
   REMOTE COMPONENT SELECTION
========================================= */

const RemoteSelectionHighlight = memo(function RemoteSelectionHighlight({
  model,
  selection,
  participant,
  showLabels = true,
  showGlow = true,
}) {
  const groupRef = useRef(null);
  const boxRef = useRef(null);
  const labelRef = useRef(null);

  const objectRef = useRef(null);

  const boundsRef = useRef(new Box3());

  const centerRef = useRef(new Vector3());

  const sizeRef = useRef(new Vector3());

  const lastCheckRef = useRef(0);

  const color = safeColor(participant?.color || selection.color);

  const name = participant?.name || selection.participantName || "Designer";

  useEffect(() => {
    objectRef.current = findComponent(model, selection.objectId);
  }, [model, selection.objectId]);

  useFrame((state) => {
    const group = groupRef.current;

    if (!group) return;

    const elapsed = state.clock.elapsedTime;

    if (elapsed - lastCheckRef.current > 0.1) {
      lastCheckRef.current = elapsed;

      let object = objectRef.current;

      if (!object || !model?.getObjectById(object.id)) {
        object = findComponent(model, selection.objectId);

        objectRef.current = object;
      }

      if (!object || !isObjectVisible(object)) {
        group.visible = false;
        return;
      }

      object.updateWorldMatrix(true, true);

      const bounds = boundsRef.current.setFromObject(object);

      if (bounds.isEmpty()) {
        group.visible = false;
        return;
      }

      bounds.getCenter(centerRef.current);
      bounds.getSize(sizeRef.current);

      group.visible = true;

      group.position.copy(centerRef.current);

      if (boxRef.current) {
        boxRef.current.scale.set(
          Math.max(sizeRef.current.x, 0.001) * 1.025,
          Math.max(sizeRef.current.y, 0.001) * 1.025,
          Math.max(sizeRef.current.z, 0.001) * 1.025,
        );
      }

      if (labelRef.current) {
        labelRef.current.position.set(0, sizeRef.current.y / 2 + 0.12, 0);
      }
    }
  });

  const edges = useMemo(() => {
    const p = [
      [-0.5, -0.5, -0.5],
      [0.5, -0.5, -0.5],
      [0.5, 0.5, -0.5],
      [-0.5, 0.5, -0.5],
      [-0.5, -0.5, 0.5],
      [0.5, -0.5, 0.5],
      [0.5, 0.5, 0.5],
      [-0.5, 0.5, 0.5],
    ];

    return [
      [p[0], p[1]],
      [p[1], p[2]],
      [p[2], p[3]],
      [p[3], p[0]],
      [p[4], p[5]],
      [p[5], p[6]],
      [p[6], p[7]],
      [p[7], p[4]],
      [p[0], p[4]],
      [p[1], p[5]],
      [p[2], p[6]],
      [p[3], p[7]],
    ];
  }, []);

  return (
    <group
      ref={groupRef}
      visible={false}
      userData={{
        isRemoteInteraction: true,
        excludeFromModelExport: true,
      }}
    >
      <group ref={boxRef}>
        {edges.map((points, index) => (
          <group key={index}>
            {showGlow && (
              <Line
                points={points}
                color={color}
                lineWidth={5}
                transparent
                opacity={0.12}
                depthWrite={false}
                depthTest={false}
                raycast={NO_RAYCAST}
              />
            )}

            <Line
              points={points}
              color={color}
              lineWidth={1.8}
              transparent
              opacity={0.95}
              depthWrite={false}
              depthTest={false}
              raycast={NO_RAYCAST}
            />
          </group>
        ))}

        <mesh raycast={NO_RAYCAST}>
          <boxGeometry args={[1, 1, 1]} />

          <meshBasicMaterial
            color={color}
            transparent
            opacity={0.035}
            depthWrite={false}
          />
        </mesh>
      </group>

      {showLabels && (
        <group ref={labelRef}>
          <Html
            center
            style={{
              pointerEvents: "none",
            }}
            zIndexRange={[30, 0]}
          >
            <div
              className="mxc-selection-label"
              style={{
                "--remote-color": color,
              }}
            >
              <span className="mxc-selection-indicator" />

              <div>
                <strong>{name}</strong>

                <small>{selection.objectName || "Selected component"}</small>
              </div>
            </div>
          </Html>
        </group>
      )}
    </group>
  );
});

/* =========================================
   ANIMATED SPATIAL POINTER
========================================= */

const RemoteSpatialPointer = memo(function RemoteSpatialPointer({
  pointer,
  participant,
  showLabels = true,
  showGlow = true,
  smoothing = 12,
  pointerSize = 0.045,
}) {
  const groupRef = useRef(null);
  const ringRef = useRef(null);
  const outerRingRef = useRef(null);
  const glowRef = useRef(null);

  const initializedRef = useRef(false);

  const target = useMemo(
    () => new Vector3(...pointer.position),
    [pointer.position],
  );

  const color = safeColor(participant?.color || pointer.color);

  const name = participant?.name || pointer.name || "Designer";

  const glowColor = useMemo(
    () => new Color(color).lerp(new Color("#ffffff"), 0.45),
    [color],
  );

  const size = Math.max(0.001, Number(pointerSize) || 0.045);

  useFrame((state, delta) => {
    const group = groupRef.current;

    if (!group) return;

    const time = state.clock.elapsedTime;

    if (!initializedRef.current) {
      group.position.copy(target);

      initializedRef.current = true;
    }

    const alpha = 1 - Math.exp(-Math.max(1, smoothing) * delta);

    group.position.lerp(target, alpha);

    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.8;
    }

    if (outerRingRef.current) {
      outerRingRef.current.rotation.z -= delta * 0.45;
    }

    if (glowRef.current) {
      const pulse = 1 + Math.sin(time * 3.5) * 0.18;

      glowRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <group
      ref={groupRef}
      userData={{
        isRemoteInteraction: true,
        excludeFromModelExport: true,
      }}
    >
      {/* Bright pointer core */}

      <mesh raycast={NO_RAYCAST}>
        <sphereGeometry args={[size, 16, 16]} />

        <meshBasicMaterial
          color={glowColor}
          depthTest={false}
          depthWrite={false}
        />
      </mesh>

      {/* Animated glow */}

      {showGlow && (
        <group ref={glowRef}>
          <mesh raycast={NO_RAYCAST}>
            <sphereGeometry args={[size * 2, 16, 16]} />

            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.15}
              depthTest={false}
              depthWrite={false}
            />
          </mesh>

          <mesh raycast={NO_RAYCAST}>
            <sphereGeometry args={[size * 3.2, 16, 16]} />

            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.045}
              depthTest={false}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* Camera-facing spatial rings */}

      <Billboard>
        <group ref={ringRef}>
          <mesh raycast={NO_RAYCAST}>
            <ringGeometry
              args={[size * 2.3, size * 2.55, 48, 1, 0, Math.PI * 1.55]}
            />

            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.9}
              depthTest={false}
              depthWrite={false}
            />
          </mesh>
        </group>

        <group ref={outerRingRef}>
          <mesh raycast={NO_RAYCAST}>
            <ringGeometry
              args={[size * 3.3, size * 3.45, 48, 1, 0, Math.PI * 1.2]}
            />

            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.4}
              depthTest={false}
              depthWrite={false}
            />
          </mesh>
        </group>

        {/* Crosshair indicators */}

        {[
          [
            [-size * 4, 0, 0],
            [-size * 3, 0, 0],
          ],
          [
            [size * 3, 0, 0],
            [size * 4, 0, 0],
          ],
          [
            [0, -size * 4, 0],
            [0, -size * 3, 0],
          ],
          [
            [0, size * 3, 0],
            [0, size * 4, 0],
          ],
        ].map((points, index) => (
          <Line
            key={index}
            points={points}
            color={color}
            lineWidth={1.5}
            depthTest={false}
            depthWrite={false}
            raycast={NO_RAYCAST}
          />
        ))}
      </Billboard>

      {/* Participant name tag */}

      {showLabels && (
        <Html
          position={[0, size * 5, 0]}
          center
          style={{
            pointerEvents: "none",
          }}
          zIndexRange={[30, 0]}
        >
          <div
            className="mxc-spatial-pointer-label"
            style={{
              "--remote-color": color,
            }}
          >
            <Crosshair size={13} />

            <strong>{name}</strong>

            <span>POINTER</span>
          </div>
        </Html>
      )}
    </group>
  );
});

/* =========================================
   MAIN THREE.JS INTERACTION LAYER

   Mount inside Canvas, outside the
   transformed model group.
========================================= */

export default function RemoteInteractionLayer({
  enabled = true,
  connected = false,
  model = null,
  participants = [],
  remoteSelections = {},
  remotePointers = {},
  localUserId = null,
  settings = {},
}) {
  const config = {
    ...DEFAULT_SETTINGS,
    ...settings,
  };

  const participantMap = useMemo(
    () =>
      new Map(participants.map((participant) => [participant.id, participant])),
    [participants],
  );

  const selections = useMemo(
    () =>
      Object.entries(remoteSelections).filter(
        ([id, selection]) =>
          id !== localUserId &&
          selection &&
          typeof selection.objectId === "string" &&
          selection.objectId.length > 0,
      ),
    [remoteSelections, localUserId],
  );

  const pointers = useMemo(
    () =>
      Object.entries(remotePointers).filter(
        ([id, pointer]) =>
          id !== localUserId &&
          pointer &&
          pointer.visible !== false &&
          validPosition(pointer.position),
      ),
    [remotePointers, localUserId],
  );

  if (!enabled || !connected) {
    return null;
  }

  return (
    <group
      name="MorphiXRemoteInteractionLayer"
      userData={{
        isRemoteInteraction: true,
        excludeFromModelExport: true,
      }}
    >
      {/* Remote component selections */}

      {config.showSelections &&
        model &&
        selections.map(([id, selection]) => (
          <RemoteSelectionHighlight
            key={`${id}:${selection.objectId}`}
            model={model}
            selection={selection}
            participant={participantMap.get(id)}
            showLabels={config.showLabels}
            showGlow={config.showGlow}
          />
        ))}

      {/* Remote spatial laser pointers */}

      {config.showSpatialPointers &&
        pointers.map(([id, pointer]) => (
          <RemoteSpatialPointer
            key={id}
            pointer={pointer}
            participant={participantMap.get(id)}
            showLabels={config.showLabels}
            showGlow={config.showGlow}
            smoothing={config.smoothing}
            pointerSize={config.pointerSize}
          />
        ))}
    </group>
  );
}

/* =========================================
   VIEWPORT CURSOR BROADCAST HANDLERS
========================================= */

export function createCursorHandlers(syncCursor, enabled = true) {
  return {
    onPointerMove(event) {
      if (!enabled || typeof syncCursor !== "function") {
        return;
      }

      const bounds = event.currentTarget.getBoundingClientRect();

      if (!bounds.width || !bounds.height) {
        return;
      }

      const x = (event.clientX - bounds.left) / bounds.width;

      const y = (event.clientY - bounds.top) / bounds.height;

      syncCursor(MathUtils.clamp(x, 0, 1), MathUtils.clamp(y, 0, 1), true);
    },

    onPointerLeave() {
      if (enabled && typeof syncCursor === "function") {
        syncCursor(0, 0, false);
      }
    },
  };
}

/* =========================================
   STABLE COMPONENT IDENTIFIERS

   Assign before local model editing.
   All participants must load the same asset.
========================================= */

export function assignCollaborationIds(model, assetId = "model") {
  if (!model) return 0;

  let count = 0;

  function visit(object, path) {
    if (
      object.userData?.isRemoteInteraction ||
      object.userData?.isAnnotationLayer
    ) {
      return;
    }

    object.userData.collaborationId = `${assetId}:${path}`;

    count += 1;

    object.children.forEach((child, index) => {
      visit(child, `${path}.${index}`);
    });
  }

  visit(model, "0");

  return count;
}

export function getCollaborationId(object) {
  return object?.userData?.collaborationId || null;
}

/* =========================================
   SERIALIZE OBJECT TRANSFORM
========================================= */

export function serializeRemoteTransform(object) {
  if (!object) return null;

  const objectId = getCollaborationId(object);

  if (!objectId) return null;

  return {
    objectId,

    objectName: object.name || "Component",

    position: object.position.toArray(),

    rotation: [object.rotation.x, object.rotation.y, object.rotation.z],

    rotationOrder: object.rotation.order,

    scale: object.scale.toArray(),
  };
}

/* =========================================
   APPLY REMOTE OBJECT TRANSFORM
========================================= */

export function applyRemoteTransform(model, transform) {
  if (
    !model ||
    !transform ||
    !validPosition(transform.position) ||
    !validPosition(transform.rotation) ||
    !validPosition(transform.scale)
  ) {
    return false;
  }

  const object = findComponent(model, transform.objectId);

  if (!object) return false;

  const validOrders = ["XYZ", "XZY", "YXZ", "YZX", "ZXY", "ZYX"];

  const order = validOrders.includes(transform.rotationOrder)
    ? transform.rotationOrder
    : object.rotation.order;

  object.position.fromArray(transform.position);

  object.rotation.set(
    transform.rotation[0],
    transform.rotation[1],
    transform.rotation[2],
    order,
  );

  object.scale.fromArray(transform.scale);

  object.updateMatrix();

  object.updateWorldMatrix(true, true);

  return true;
}

/* =========================================
   SERIALIZE CAMERA STATE
========================================= */

export function serializeRemoteCamera(camera, controls) {
  if (!camera || !controls?.target) {
    return null;
  }

  return {
    position: camera.position.toArray(),

    target: controls.target.toArray(),

    zoom: camera.zoom,

    cameraType: camera.isOrthographicCamera ? "orthographic" : "perspective",
  };
}

/* =========================================
   APPLY REMOTE CAMERA STATE
========================================= */

export function applyRemoteCamera(camera, controls, cameraState) {
  if (
    !camera ||
    !controls ||
    !cameraState ||
    !validPosition(cameraState.position) ||
    !validPosition(cameraState.target)
  ) {
    return false;
  }

  const cameraType = camera.isOrthographicCamera
    ? "orthographic"
    : "perspective";

  if (cameraState.cameraType && cameraState.cameraType !== cameraType) {
    return false;
  }

  camera.position.fromArray(cameraState.position);

  controls.target.fromArray(cameraState.target);

  if (Number.isFinite(cameraState.zoom) && cameraState.zoom > 0) {
    camera.zoom = MathUtils.clamp(cameraState.zoom, 0.01, 100);
  }

  camera.updateProjectionMatrix();

  controls.update();

  return true;
}

export {
  DEFAULT_SETTINGS as DEFAULT_REMOTE_SETTINGS,
  RemoteSelectionHighlight,
  RemoteSpatialPointer,
};
