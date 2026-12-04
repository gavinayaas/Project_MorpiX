import { memo, useMemo, useRef } from "react";

import { useFrame } from "@react-three/fiber";

import { Line, Html, Billboard } from "@react-three/drei";

import { Vector3, Color, DoubleSide } from "three";

/* =========================================
   MORPHIX — 3D AIR DRAWING RENDERER
========================================= */

const DEFAULT_COLOR = "#ff6508";

const DEFAULT_LASER = {
  visible: false,
  position: [0, 0, 0],
  color: "#ff3344",
  size: 0.045,
  onSurface: false,
};

/* =========================================
   VALIDATION UTILITIES
========================================= */

function isValidPoint(point) {
  return (
    Array.isArray(point) && point.length === 3 && point.every(Number.isFinite)
  );
}

function getSafeColor(color) {
  return typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color)
    ? color
    : DEFAULT_COLOR;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/* =========================================
   STROKE POINT PROCESSING
========================================= */

function preparePoints(points) {
  if (!Array.isArray(points)) {
    return [];
  }

  const result = [];

  points.forEach((point) => {
    if (!isValidPoint(point)) {
      return;
    }

    const vector = new Vector3(point[0], point[1], point[2]);

    const previous = result[result.length - 1];

    if (!previous || previous.distanceToSquared(vector) > 0.00000001) {
      result.push(vector);
    }
  });

  return result;
}

/* =========================================
   PREMIUM STROKE RENDERING
========================================= */

const DrawingStroke = memo(function DrawingStroke({
  stroke,
  active = false,
  selected = false,
  showGlow = true,
  showEndpoints = false,
  depthTest = true,
}) {
  const points = useMemo(() => preparePoints(stroke?.points), [stroke?.points]);

  const color = getSafeColor(stroke?.color);

  const thickness = clamp(Number(stroke?.thickness) || 3, 1, 30);

  const opacity = clamp(
    Number.isFinite(stroke?.opacity) ? stroke.opacity : 1,
    0.05,
    1,
  );

  const highlighter = stroke?.tool === "highlighter";

  if (!points.length) {
    return null;
  }

  const firstPoint = points[0];

  const lastPoint = points[points.length - 1];

  return (
    <group
      name={`annotation-${stroke.id}`}
      userData={{
        isAnnotation: true,
        annotationId: stroke.id,
      }}
    >
      {/* Soft outer glow */}

      {showGlow && !highlighter && points.length > 1 && (
        <Line
          points={points}
          color={color}
          lineWidth={thickness + 5}
          transparent
          opacity={active ? 0.18 : 0.09}
          depthTest={depthTest}
          depthWrite={false}
          renderOrder={20}
          toneMapped={false}
          raycast={() => null}
        />
      )}

      {/* Selected stroke outline */}

      {selected && points.length > 1 && (
        <Line
          points={points}
          color="#ffffff"
          lineWidth={thickness + 4}
          transparent
          opacity={0.85}
          depthTest={depthTest}
          depthWrite={false}
          renderOrder={21}
          toneMapped={false}
          raycast={() => null}
        />
      )}

      {/* Main annotation stroke */}

      {points.length > 1 && (
        <Line
          points={points}
          color={color}
          lineWidth={thickness}
          transparent={opacity < 1}
          opacity={opacity}
          depthTest={depthTest}
          depthWrite={false}
          renderOrder={22}
          toneMapped={false}
          raycast={() => null}
        />
      )}

      {/* Starting point */}

      {showEndpoints && points.length > 1 && (
        <mesh position={firstPoint} renderOrder={23} raycast={() => null}>
          <sphereGeometry args={[0.018, 12, 12]} />

          <meshBasicMaterial
            color={color}
            depthTest={depthTest}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Live drawing tip */}

      {(active || showEndpoints || points.length === 1) && (
        <mesh position={lastPoint} renderOrder={24} raycast={() => null}>
          <sphereGeometry args={[active ? 0.025 : 0.018, 16, 16]} />

          <meshBasicMaterial
            color={color}
            transparent
            opacity={opacity}
            depthTest={depthTest}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
});

/* =========================================
   ANIMATED LASER POINTER
========================================= */

function SpatialLaserPointer({ laser, showLabel = true, depthTest = true }) {
  const groupRef = useRef(null);

  const pulseRef = useRef(null);

  const ringRef = useRef(null);

  const outerRingRef = useRef(null);

  const glowMaterialRef = useRef(null);

  const ringMaterialRef = useRef(null);

  const targetRef = useRef(new Vector3());

  const initializedRef = useRef(false);

  const visible = Boolean(laser?.visible) && isValidPoint(laser?.position);

  const size = clamp(Number(laser?.size) || 0.045, 0.005, 0.5);

  const color = getSafeColor(laser?.color || "#ff3344");

  const brightColor = useMemo(
    () => new Color(color).lerp(new Color("#ffffff"), 0.55),
    [color],
  );

  useFrame((state, delta) => {
    const group = groupRef.current;

    if (!group) return;

    group.visible = visible;

    if (!visible) {
      initializedRef.current = false;
      return;
    }

    const time = state.clock.elapsedTime;

    targetRef.current.set(
      laser.position[0],
      laser.position[1],
      laser.position[2],
    );

    if (!initializedRef.current) {
      group.position.copy(targetRef.current);

      initializedRef.current = true;
    } else {
      const alpha = 1 - Math.exp(-delta * 24);

      group.position.lerp(targetRef.current, alpha);
    }

    if (pulseRef.current) {
      const pulse = 1 + Math.sin(time * 5) * 0.18;

      pulseRef.current.scale.setScalar(pulse);
    }

    if (ringRef.current) {
      const pulse = 1 + Math.sin(time * 3) * 0.12;

      ringRef.current.scale.setScalar(pulse);

      ringRef.current.rotation.z += delta * 0.7;
    }

    if (outerRingRef.current) {
      outerRingRef.current.rotation.z -= delta * 0.45;
    }

    if (glowMaterialRef.current) {
      glowMaterialRef.current.opacity = 0.12 + Math.sin(time * 4) * 0.04;
    }

    if (ringMaterialRef.current) {
      ringMaterialRef.current.opacity = 0.65 + Math.sin(time * 3) * 0.2;
    }
  });

  return (
    <group
      ref={groupRef}
      visible={visible}
      name="morphix-spatial-laser"
      userData={{
        isAnnotation: true,
      }}
    >
      {/* Outer volumetric glow */}

      <mesh ref={pulseRef} renderOrder={30} raycast={() => null}>
        <sphereGeometry args={[size * 2.5, 24, 24]} />

        <meshBasicMaterial
          ref={glowMaterialRef}
          color={color}
          transparent
          opacity={0.12}
          depthTest={depthTest}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Secondary glow */}

      <mesh renderOrder={31} raycast={() => null}>
        <sphereGeometry args={[size * 1.5, 24, 24]} />

        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.25}
          depthTest={depthTest}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Bright laser core */}

      <mesh renderOrder={32} raycast={() => null}>
        <sphereGeometry args={[size * 0.65, 24, 24]} />

        <meshBasicMaterial
          color={brightColor}
          depthTest={depthTest}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Camera-facing targeting rings */}

      <Billboard follow>
        <group ref={ringRef}>
          <mesh renderOrder={33} raycast={() => null}>
            <ringGeometry args={[size * 1.9, size * 2.1, 48]} />

            <meshBasicMaterial
              ref={ringMaterialRef}
              color={color}
              transparent
              opacity={0.8}
              side={DoubleSide}
              depthTest={depthTest}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        </group>

        <group ref={outerRingRef}>
          {[0, 1, 2, 3].map((index) => (
            <mesh
              key={index}
              rotation={[0, 0, (index * Math.PI) / 2]}
              renderOrder={34}
              raycast={() => null}
            >
              <ringGeometry
                args={[size * 2.8, size * 2.95, 20, 1, 0, Math.PI / 3]}
              />

              <meshBasicMaterial
                color={color}
                transparent
                opacity={0.55}
                side={DoubleSide}
                depthTest={depthTest}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>

        {/* Precision crosshair */}

        {[0, 1, 2, 3].map((index) => (
          <group key={index} rotation={[0, 0, (index * Math.PI) / 2]}>
            <mesh
              position={[size * 3.6, 0, 0]}
              renderOrder={35}
              raycast={() => null}
            >
              <planeGeometry args={[size * 0.85, size * 0.09]} />

              <meshBasicMaterial
                color={brightColor}
                transparent
                opacity={0.9}
                depthTest={depthTest}
                depthWrite={false}
                toneMapped={false}
                side={DoubleSide}
              />
            </mesh>
          </group>
        ))}
      </Billboard>

      {/* Live spatial pointer label */}

      {visible && showLabel && (
        <Html
          position={[size * 3, size * 4, 0]}
          center
          style={{
            pointerEvents: "none",
          }}
          zIndexRange={[20, 0]}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 7,
              padding: "7px 11px",
              borderRadius: 9,
              border: `1px solid ${color}66`,
              background: "rgba(20, 22, 29, 0.9)",
              backdropFilter: "blur(12px)",
              color: "#ffffff",
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: "0.7px",
              whiteSpace: "nowrap",
              boxShadow: `0 4px 20px ${color}22`,
              userSelect: "none",
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: color,
                boxShadow: `0 0 10px ${color}`,
              }}
            />
            LASER POINTER
            <span
              style={{
                color: "#9ca3af",
                fontSize: 8,
              }}
            >
              {laser.onSurface ? "SURFACE" : "PLANE"}
            </span>
          </div>
        </Html>
      )}
    </group>
  );
}

/* =========================================
   ANIMATED LIVE DRAWING CURSOR
========================================= */

function DrawingCursor({
  position,
  color = DEFAULT_COLOR,
  thickness = 3,
  highlighter = false,
  depthTest = true,
}) {
  const ringRef = useRef(null);

  const pulseRef = useRef(null);

  const size = clamp(thickness * 0.009, 0.015, 0.18);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;

    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 1.2;
    }

    if (pulseRef.current) {
      pulseRef.current.scale.setScalar(1 + Math.sin(time * 6) * 0.2);
    }
  });

  if (!isValidPoint(position)) {
    return null;
  }

  return (
    <group
      position={position}
      name="morphix-drawing-cursor"
      userData={{
        isAnnotation: true,
      }}
    >
      <mesh ref={pulseRef} renderOrder={40} raycast={() => null}>
        <sphereGeometry args={[size * 1.7, 16, 16]} />

        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.12}
          depthTest={depthTest}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      <Billboard follow>
        <group ref={ringRef}>
          {[0, 1, 2].map((index) => (
            <mesh
              key={index}
              rotation={[0, 0, (index * Math.PI * 2) / 3]}
              renderOrder={41}
              raycast={() => null}
            >
              <ringGeometry
                args={[size * 1.9, size * 2.1, 24, 1, 0, Math.PI / 2]}
              />

              <meshBasicMaterial
                color={color}
                transparent
                opacity={0.9}
                depthTest={depthTest}
                depthWrite={false}
                toneMapped={false}
                side={DoubleSide}
              />
            </mesh>
          ))}
        </group>
      </Billboard>

      <Html
        position={[size * 3, size * 4, 0]}
        center
        style={{
          pointerEvents: "none",
        }}
        zIndexRange={[20, 0]}
      >
        <div
          style={{
            padding: "6px 10px",
            borderRadius: 8,
            background: "rgba(20, 22, 29, 0.88)",
            border: `1px solid ${color}66`,
            color: "#ffffff",
            fontSize: 10,
            fontWeight: 700,
            whiteSpace: "nowrap",
            backdropFilter: "blur(10px)",
            userSelect: "none",
          }}
        >
          {highlighter ? "HIGHLIGHTING" : "AIR DRAWING"}
        </div>
      </Html>
    </group>
  );
}

/* =========================================
   OPTIONAL SPATIAL ERASER CURSOR
========================================= */

function EraserCursor({ position, radius = 0.15, depthTest = true }) {
  const ringRef = useRef(null);

  const size = clamp(Number(radius) || 0.15, 0.005, 5);

  useFrame((state) => {
    if (ringRef.current) {
      ringRef.current.rotation.z = state.clock.elapsedTime * 0.5;
    }
  });

  if (!isValidPoint(position)) {
    return null;
  }

  return (
    <group
      position={position}
      name="morphix-eraser-cursor"
      userData={{
        isAnnotation: true,
      }}
    >
      <mesh renderOrder={40} raycast={() => null}>
        <sphereGeometry args={[size, 20, 20]} />

        <meshBasicMaterial
          color="#ef4444"
          transparent
          opacity={0.07}
          depthTest={depthTest}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      <Billboard follow>
        <group ref={ringRef}>
          {[0, 1, 2, 3].map((index) => (
            <mesh
              key={index}
              rotation={[0, 0, (index * Math.PI) / 2]}
              renderOrder={41}
              raycast={() => null}
            >
              <ringGeometry args={[size * 0.96, size, 24, 1, 0, Math.PI / 3]} />

              <meshBasicMaterial
                color="#ef4444"
                transparent
                opacity={0.85}
                side={DoubleSide}
                depthTest={depthTest}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      </Billboard>
    </group>
  );
}

/* =========================================
   MAIN AIR DRAWING LAYER

   Mount inside React Three Fiber Canvas.
========================================= */

export default function AirDrawingLayer({
  enabled = true,
  visible = true,

  strokes = [],
  currentStroke = null,

  laser = DEFAULT_LASER,

  selectedStrokeId = null,

  showGlow = true,
  showEndpoints = false,
  showLabels = true,
  showCursor = true,

  depthTest = true,

  eraserPosition = null,
  eraserRadius = 0.15,
  eraserActive = false,
}) {
  const safeStrokes = Array.isArray(strokes) ? strokes : [];

  const activePoints = currentStroke?.points || [];

  const activePosition =
    activePoints.length > 0 ? activePoints[activePoints.length - 1] : null;

  const hasActiveStroke =
    enabled && Boolean(currentStroke) && activePoints.length > 0;

  return (
    <group
      name="MorphiX-AirDrawingLayer"
      visible={visible}
      userData={{
        isAnnotationLayer: true,
        excludeFromModelExport: true,
      }}
    >
      {/* Completed annotations */}

      {safeStrokes.map((stroke) => (
        <DrawingStroke
          key={stroke.id}
          stroke={stroke}
          selected={selectedStrokeId === stroke.id}
          showGlow={showGlow}
          showEndpoints={showEndpoints}
          depthTest={depthTest}
        />
      ))}

      {/* Real-time stroke preview */}

      {hasActiveStroke && (
        <DrawingStroke
          stroke={currentStroke}
          active
          showGlow={showGlow}
          depthTest={depthTest}
        />
      )}

      {/* Live fingertip drawing cursor */}

      {visible && hasActiveStroke && showCursor && (
        <DrawingCursor
          position={activePosition}
          color={getSafeColor(currentStroke.color)}
          thickness={currentStroke.thickness}
          highlighter={currentStroke.tool === "highlighter"}
          depthTest={depthTest}
        />
      )}

      {/* Spatial laser pointer */}

      {enabled && visible && (
        <SpatialLaserPointer
          laser={laser}
          showLabel={showLabels}
          depthTest={depthTest}
        />
      )}

      {/* Spatial eraser radius */}

      {enabled && visible && eraserActive && eraserPosition && (
        <EraserCursor
          position={eraserPosition}
          radius={eraserRadius}
          depthTest={depthTest}
        />
      )}
    </group>
  );
}

export { DrawingStroke, SpatialLaserPointer, DrawingCursor, EraserCursor };
