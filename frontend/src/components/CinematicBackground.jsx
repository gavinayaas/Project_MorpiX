import {
  Suspense,
  Component,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { Canvas, useFrame, useThree } from "@react-three/fiber";

import { Float, RoundedBox, MeshDistortMaterial } from "@react-three/drei";

import * as THREE from "three";

import "./CinematicBackground.css";

/* =====================================================
   MORPHIX CINEMATIC ENGINE
===================================================== */

const ORANGE = "#ff6508";
const SILVER = "#c7ced8";
const BLACK = "#171a22";

const QUALITY = {
  low: {
    particles: 70,
    segments: 24,
    dpr: 1,
    objects: 3,
  },

  balanced: {
    particles: 160,
    segments: 48,
    dpr: 1.5,
    objects: 5,
  },

  high: {
    particles: 300,
    segments: 64,
    dpr: 2,
    objects: 6,
  },
};

/* =====================================================
   REDUCED MOTION
===================================================== */

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");

    const update = () => {
      setReduced(query.matches);
    };

    update();

    query.addEventListener("change", update);

    return () => {
      query.removeEventListener("change", update);
    };
  }, []);

  return reduced;
}

/* =====================================================
   PAGE VISIBILITY
===================================================== */

function usePageVisibility() {
  const [visible, setVisible] = useState(() => !document.hidden);

  useEffect(() => {
    const update = () => {
      setVisible(!document.hidden);
    };

    document.addEventListener("visibilitychange", update);

    return () => {
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return visible;
}

/* =====================================================
   WEBGL ERROR BOUNDARY
===================================================== */

class BackgroundErrorBoundary extends Component {
  constructor(props) {
    super(props);

    this.state = {
      failed: false,
    };
  }

  static getDerivedStateFromError() {
    return {
      failed: true,
    };
  }

  componentDidCatch(error) {
    this.props.onError?.(error);
  }

  render() {
    if (this.state.failed) {
      return <div className="mx-cinematic-fallback" />;
    }

    return this.props.children;
  }
}

/* =====================================================
   METALLIC MATERIAL
===================================================== */

function MetalMaterial({ color = SILVER, metalness = 0.85, roughness = 0.24 }) {
  return (
    <meshStandardMaterial
      color={color}
      metalness={metalness}
      roughness={roughness}
      envMapIntensity={1}
    />
  );
}

/* =====================================================
   EMISSIVE ORANGE MATERIAL
===================================================== */

function EnergyMaterial({ intensity = 2, color = ORANGE }) {
  return (
    <meshStandardMaterial
      color={color}
      emissive={color}
      emissiveIntensity={intensity}
      metalness={0.35}
      roughness={0.25}
    />
  );
}

/* =====================================================
   ROBOTIC ENERGY CORE
===================================================== */

function EnergyCore({
  position = [0, 0, 0],
  scale = 1,
  animated = true,
  segments = 48,
}) {
  const group = useRef();
  const inner = useRef();
  const ringOne = useRef();
  const ringTwo = useRef();
  const ringThree = useRef();

  useFrame(({ clock }, delta) => {
    if (!animated) return;

    const time = clock.elapsedTime;

    if (group.current) {
      group.current.rotation.y += delta * 0.16;
      group.current.rotation.x = Math.sin(time * 0.4) * 0.18;
    }

    if (inner.current) {
      inner.current.rotation.x += delta * 0.35;
      inner.current.rotation.z += delta * 0.22;
    }

    if (ringOne.current) {
      ringOne.current.rotation.z += delta * 0.4;
    }

    if (ringTwo.current) {
      ringTwo.current.rotation.x += delta * 0.28;
    }

    if (ringThree.current) {
      ringThree.current.rotation.y -= delta * 0.35;
    }
  });

  return (
    <group ref={group} position={position} scale={scale}>
      <mesh ref={inner}>
        <icosahedronGeometry args={[0.68, 2]} />

        <MeshDistortMaterial
          color={ORANGE}
          emissive={ORANGE}
          emissiveIntensity={1.2}
          metalness={0.65}
          roughness={0.2}
          distort={animated ? 0.15 : 0}
          speed={animated ? 1.5 : 0}
        />
      </mesh>

      <mesh>
        <icosahedronGeometry args={[0.92, 1]} />

        <meshBasicMaterial
          color="#ffad76"
          wireframe
          transparent
          opacity={0.22}
        />
      </mesh>

      <group ref={ringOne} rotation={[Math.PI / 3, 0, 0]}>
        <mesh>
          <torusGeometry args={[1.15, 0.075, 12, segments]} />

          <MetalMaterial />
        </mesh>

        <mesh>
          <torusGeometry args={[1.15, 0.022, 8, segments]} />

          <EnergyMaterial intensity={3} />
        </mesh>
      </group>

      <group ref={ringTwo} rotation={[0, Math.PI / 3, 0]}>
        <mesh>
          <torusGeometry args={[1.32, 0.045, 12, segments]} />

          <MetalMaterial color={BLACK} />
        </mesh>
      </group>

      <group ref={ringThree} rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <torusGeometry args={[1.48, 0.018, 8, segments]} />

          <EnergyMaterial intensity={2} />
        </mesh>
      </group>

      <pointLight color={ORANGE} intensity={3} distance={4} decay={2} />
    </group>
  );
}

/* =====================================================
   MECHANICAL GEAR
===================================================== */

function MechanicalGear({
  position,
  scale = 1,
  animated = true,
  segments = 48,
}) {
  const gear = useRef();

  const teeth = useMemo(() => {
    return Array.from({ length: 16 }, (_, index) => {
      const angle = (index / 16) * Math.PI * 2;

      return {
        angle,
        x: Math.cos(angle) * 0.94,
        y: Math.sin(angle) * 0.94,
      };
    });
  }, []);

  useFrame((_, delta) => {
    if (!animated || !gear.current) return;

    gear.current.rotation.z += delta * 0.2;
    gear.current.rotation.y += delta * 0.08;
  });

  return (
    <group position={position} scale={scale}>
      <group ref={gear} rotation={[0.4, 0.5, 0]}>
        <mesh>
          <torusGeometry args={[0.75, 0.19, 16, segments]} />

          <MetalMaterial color="#8b929e" roughness={0.32} />
        </mesh>

        {teeth.map((tooth, index) => (
          <mesh
            key={index}
            position={[tooth.x, tooth.y, 0]}
            rotation={[0, 0, tooth.angle]}
          >
            <boxGeometry args={[0.34, 0.24, 0.32]} />

            <MetalMaterial color="#b6beca" />
          </mesh>
        ))}

        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.31, 0.31, 0.42, 32]} />

          <MetalMaterial color={BLACK} />
        </mesh>

        <mesh position={[0, 0, 0.24]}>
          <torusGeometry args={[0.29, 0.035, 8, 32]} />

          <EnergyMaterial />
        </mesh>

        {[0, 1, 2, 3].map((index) => {
          const angle = (index * Math.PI) / 2;

          return (
            <mesh
              key={index}
              position={[Math.cos(angle) * 0.47, Math.sin(angle) * 0.47, 0]}
              rotation={[0, 0, angle]}
            >
              <boxGeometry args={[0.48, 0.14, 0.18]} />

              <MetalMaterial />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

/* =====================================================
   FUTURISTIC ROBOT HEAD
===================================================== */

function RobotHead({ position, scale = 1, animated = true }) {
  const robot = useRef();

  useFrame(({ clock }) => {
    if (!animated || !robot.current) return;

    const time = clock.elapsedTime;

    robot.current.rotation.y = Math.sin(time * 0.45) * 0.65;

    robot.current.rotation.x = Math.sin(time * 0.3) * 0.12;
  });

  return (
    <group position={position} scale={scale}>
      <group ref={robot} rotation={[0, -0.3, 0]}>
        <RoundedBox args={[1.55, 1.3, 1.15]} radius={0.28} smoothness={4}>
          <MetalMaterial color="#e2e5ea" metalness={0.65} />
        </RoundedBox>

        {/* Face visor */}

        <RoundedBox
          args={[1.3, 0.62, 0.18]}
          position={[0, 0.12, 0.59]}
          radius={0.16}
          smoothness={4}
        >
          <MetalMaterial color="#080b10" roughness={0.1} />
        </RoundedBox>

        {/* Eyes */}

        {[-0.34, 0.34].map((x) => (
          <group key={x} position={[x, 0.15, 0.7]}>
            <RoundedBox args={[0.3, 0.13, 0.045]} radius={0.05} smoothness={3}>
              <EnergyMaterial intensity={3} />
            </RoundedBox>

            <pointLight color={ORANGE} intensity={0.5} distance={0.7} />
          </group>
        ))}

        {/* Lower face */}

        <RoundedBox
          args={[0.65, 0.14, 0.1]}
          position={[0, -0.4, 0.58]}
          radius={0.04}
          smoothness={3}
        >
          <MetalMaterial color={BLACK} />
        </RoundedBox>

        {/* Side modules */}

        {[-0.85, 0.85].map((x) => (
          <group key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <mesh>
              <cylinderGeometry args={[0.27, 0.27, 0.22, 32]} />

              <MetalMaterial color={BLACK} />
            </mesh>

            <mesh
              position={[0, x > 0 ? -0.13 : 0.13, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <torusGeometry args={[0.2, 0.025, 8, 32]} />

              <EnergyMaterial />
            </mesh>
          </group>
        ))}

        {/* Antenna */}

        <mesh position={[0.45, 0.82, 0]}>
          <cylinderGeometry args={[0.035, 0.06, 0.4, 12]} />

          <MetalMaterial />
        </mesh>

        <mesh position={[0.45, 1.05, 0]}>
          <sphereGeometry args={[0.085, 16, 16]} />

          <EnergyMaterial intensity={3} />
        </mesh>

        {/* Neck */}

        <mesh position={[0, -0.8, 0]}>
          <cylinderGeometry args={[0.34, 0.4, 0.35, 32]} />

          <MetalMaterial color={BLACK} />
        </mesh>

        <mesh position={[0, -0.92, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.36, 0.045, 12, 32]} />

          <EnergyMaterial />
        </mesh>
      </group>
    </group>
  );
}

/* =====================================================
   ADVANCED MECHANICAL TURBINE
===================================================== */

function Turbine({ position, scale = 1, animated = true, segments = 48 }) {
  const rotor = useRef();
  const housing = useRef();

  useFrame((_, delta) => {
    if (!animated) return;

    if (rotor.current) {
      rotor.current.rotation.z += delta * 1.4;
    }

    if (housing.current) {
      housing.current.rotation.y += delta * 0.1;
    }
  });

  return (
    <group position={position} scale={scale}>
      <group ref={housing} rotation={[0.35, -0.5, 0.2]}>
        <mesh>
          <torusGeometry args={[0.95, 0.14, 16, segments]} />

          <MetalMaterial />
        </mesh>

        <mesh position={[0, 0, 0.18]}>
          <torusGeometry args={[0.95, 0.028, 8, segments]} />

          <EnergyMaterial intensity={2.5} />
        </mesh>

        <mesh position={[0, 0, -0.35]}>
          <torusGeometry args={[0.83, 0.12, 12, segments]} />

          <MetalMaterial color={BLACK} />
        </mesh>

        <group ref={rotor}>
          {Array.from({ length: 10 }, (_, index) => {
            const angle = (index / 10) * Math.PI * 2;

            return (
              <group key={index} rotation={[0, 0, angle]}>
                <RoundedBox
                  args={[0.25, 0.7, 0.12]}
                  position={[0, 0.48, 0]}
                  rotation={[0.35, 0.15, 0.28]}
                  radius={0.04}
                  smoothness={2}
                >
                  <MetalMaterial color="#aab2be" />
                </RoundedBox>
              </group>
            );
          })}

          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.25, 0.32, 0.48, 32]} />

            <MetalMaterial color={BLACK} />
          </mesh>

          <mesh position={[0, 0, 0.26]}>
            <sphereGeometry args={[0.16, 24, 24]} />

            <EnergyMaterial intensity={2} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/* =====================================================
   HOLOGRAPHIC CUBE
===================================================== */

function HolographicCube({ position, scale = 1, animated = true }) {
  const cube = useRef();
  const inner = useRef();

  useFrame((_, delta) => {
    if (!animated) return;

    if (cube.current) {
      cube.current.rotation.x += delta * 0.13;
      cube.current.rotation.y += delta * 0.2;
    }

    if (inner.current) {
      inner.current.rotation.x -= delta * 0.3;
      inner.current.rotation.z += delta * 0.2;
    }
  });

  return (
    <group position={position} scale={scale}>
      <group ref={cube} rotation={[0.4, 0.5, 0]}>
        <mesh>
          <boxGeometry args={[1.3, 1.3, 1.3]} />

          <meshBasicMaterial
            color={ORANGE}
            transparent
            opacity={0.035}
            depthWrite={false}
          />
        </mesh>

        <mesh>
          <boxGeometry args={[1.32, 1.32, 1.32]} />

          <meshBasicMaterial
            color="#ff914d"
            wireframe
            transparent
            opacity={0.65}
          />
        </mesh>

        <mesh ref={inner}>
          <octahedronGeometry args={[0.55, 0]} />

          <MetalMaterial color={ORANGE} metalness={0.7} />
        </mesh>

        <mesh>
          <octahedronGeometry args={[0.68, 0]} />

          <meshBasicMaterial
            color="#ffad76"
            wireframe
            transparent
            opacity={0.5}
          />
        </mesh>
      </group>
    </group>
  );
}

/* =====================================================
   METALLIC TORUS KNOT
===================================================== */

function MetallicKnot({ position, scale = 1, animated = true, segments = 48 }) {
  const knot = useRef();

  useFrame((_, delta) => {
    if (!animated || !knot.current) return;

    knot.current.rotation.x += delta * 0.14;
    knot.current.rotation.y += delta * 0.2;
  });

  return (
    <group position={position} scale={scale}>
      <mesh ref={knot}>
        <torusKnotGeometry args={[0.68, 0.22, segments * 2, 16, 2, 3]} />

        <MetalMaterial color="#b9c1ce" metalness={0.9} roughness={0.18} />
      </mesh>
    </group>
  );
}

/* =====================================================
   FLOATING PARTICLE SYSTEM
===================================================== */

function ParticleField({ count = 160, animated = true, lightTheme = false }) {
  const points = useRef();

  const positions = useMemo(() => {
    const data = new Float32Array(count * 3);

    let seed = 173;

    const random = () => {
      seed = (seed * 16807) % 2147483647;

      return seed / 2147483647;
    };

    for (let i = 0; i < count; i++) {
      data[i * 3] = (random() - 0.5) * 24;

      data[i * 3 + 1] = (random() - 0.5) * 15;

      data[i * 3 + 2] = (random() - 0.5) * 12;
    }

    return data;
  }, [count]);

  useFrame(({ clock }, delta) => {
    if (!animated || !points.current) return;

    points.current.rotation.y += delta * 0.018;

    points.current.position.y = Math.sin(clock.elapsedTime * 0.2) * 0.35;
  });

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>

      <pointsMaterial
        color={lightTheme ? "#e85a00" : "#ff9d60"}
        size={0.035}
        transparent
        opacity={lightTheme ? 0.32 : 0.65}
        sizeAttenuation
        depthWrite={false}
        blending={lightTheme ? THREE.NormalBlending : THREE.AdditiveBlending}
      />
    </points>
  );
}

/* =====================================================
   LARGE ORBITAL RINGS
===================================================== */

function OrbitalRings({ animated = true, segments = 48 }) {
  const group = useRef();

  useFrame((_, delta) => {
    if (!animated || !group.current) return;

    group.current.rotation.z += delta * 0.025;
    group.current.rotation.y += delta * 0.02;
  });

  return (
    <group ref={group} position={[0, 0, -3]} rotation={[0.6, 0.3, 0.2]}>
      {[3.4, 4.7, 6.1, 7.5].map((radius, index) => (
        <mesh key={radius} rotation={[index * 0.16, index * 0.1, 0]}>
          <torusGeometry args={[radius, 0.009, 6, segments * 2]} />

          <meshBasicMaterial
            color={ORANGE}
            transparent
            opacity={0.12 - index * 0.02}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/* =====================================================
   CURSOR RESPONSIVE CAMERA
===================================================== */

function CameraMotion({ animated = true, interactive = true, pointer }) {
  const { camera } = useThree();

  const target = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }, delta) => {
    if (!animated) return;

    const time = clock.elapsedTime;

    const mouseX = interactive ? pointer.current.x : 0;

    const mouseY = interactive ? pointer.current.y : 0;

    target.set(
      mouseX * 0.55 + Math.sin(time * 0.15) * 0.12,

      mouseY * 0.35 + Math.cos(time * 0.2) * 0.1,

      12,
    );

    const smoothing = 1 - Math.exp(-delta * 3);

    camera.position.lerp(target, smoothing);

    camera.lookAt(0, 0, 0);
  });

  return null;
}

/* =====================================================
   RESPONSIVE OBJECT ARRANGEMENT
===================================================== */

function SceneObjects({ quality, animated, lightTheme }) {
  const { viewport } = useThree();

  const compact = viewport.width < 12;

  const floatProps = {
    speed: animated ? 1.5 : 0,
    rotationIntensity: animated ? 0.2 : 0,
    floatIntensity: animated ? 0.55 : 0,
  };

  const horizontal = compact ? 0.65 : 1;

  return (
    <>
      <Float {...floatProps}>
        <EnergyCore
          position={[3.7 * horizontal, 1.1, -0.8]}
          scale={compact ? 0.8 : 1.15}
          animated={animated}
          segments={quality.segments}
        />
      </Float>

      <Float {...floatProps} speed={animated ? 1.1 : 0}>
        <RobotHead
          position={[-4.2 * horizontal, 1.7, -1.3]}
          scale={compact ? 0.7 : 1.05}
          animated={animated}
        />
      </Float>

      <Float {...floatProps} speed={animated ? 1.8 : 0}>
        <MechanicalGear
          position={[-3.2 * horizontal, -2.2, -0.7]}
          scale={0.85}
          animated={animated}
          segments={quality.segments}
        />
      </Float>

      {quality.objects >= 5 && (
        <>
          <Float {...floatProps} speed={animated ? 1.2 : 0}>
            <Turbine
              position={[4.5 * horizontal, -2.3, -1.5]}
              scale={0.95}
              animated={animated}
              segments={quality.segments}
            />
          </Float>

          <Float {...floatProps} speed={animated ? 2 : 0}>
            <HolographicCube
              position={[0.5, 3.4, -3.5]}
              scale={0.7}
              animated={animated}
            />
          </Float>
        </>
      )}

      {quality.objects >= 6 && (
        <Float {...floatProps}>
          <MetallicKnot
            position={[0, -3.6, -3]}
            scale={0.8}
            animated={animated}
            segments={quality.segments}
          />
        </Float>
      )}

      <ParticleField
        count={quality.particles}
        animated={animated}
        lightTheme={lightTheme}
      />

      <OrbitalRings animated={animated} segments={quality.segments} />
    </>
  );
}

/* =====================================================
   CINEMATIC LIGHTING
===================================================== */

function CinematicLights({ lightTheme }) {
  return (
    <>
      <ambientLight intensity={lightTheme ? 1.3 : 0.7} />

      <hemisphereLight color="#dbe8ff" groundColor="#50331f" intensity={1.2} />

      <directionalLight position={[5, 7, 6]} color="#fff3e7" intensity={3.5} />

      <directionalLight position={[-5, 3, 2]} color="#a9caff" intensity={2} />

      <directionalLight position={[0, 3, -6]} color={ORANGE} intensity={4} />

      <pointLight
        position={[5, -2, 3]}
        color={ORANGE}
        intensity={18}
        distance={12}
        decay={2}
      />

      <pointLight
        position={[-5, 4, 2]}
        color="#b6d0ff"
        intensity={10}
        distance={12}
        decay={2}
      />
    </>
  );
}

/* =====================================================
   COMPLETE THREE.JS SCENE
===================================================== */

function CinematicScene({
  quality,
  animated,
  interactive,
  pointer,
  lightTheme,
}) {
  return (
    <>
      <fog attach="fog" args={[lightTheme ? "#f5f6f8" : "#101116", 15, 28]} />

      <CinematicLights lightTheme={lightTheme} />

      <SceneObjects
        quality={quality}
        animated={animated}
        lightTheme={lightTheme}
      />

      <CameraMotion
        animated={animated}
        interactive={interactive}
        pointer={pointer}
      />
    </>
  );
}

/* =====================================================
   MAIN CINEMATIC BACKGROUND COMPONENT
===================================================== */

export default function CinematicBackground({
  theme = "dark",
  quality = "balanced",
  animated = true,
  interactive = true,
  opacity = 1,
  className = "",
  onError,
}) {
  const pointer = useRef({
    x: 0,
    y: 0,
  });

  const containerRef = useRef();

  const reducedMotion = useReducedMotion();

  const pageVisible = usePageVisibility();

  const [inView, setInView] = useState(true);

  const lightTheme = theme === "light";

  const qualitySettings = QUALITY[quality] || QUALITY.balanced;

  const shouldAnimate = animated && !reducedMotion && pageVisible && inView;

  /* Cursor tracking */

  useEffect(() => {
    if (!interactive || reducedMotion) return;

    const handlePointer = (event) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;

      pointer.current.y = -((event.clientY / window.innerHeight) * 2 - 1);
    };

    const resetPointer = () => {
      pointer.current.x = 0;
      pointer.current.y = 0;
    };

    window.addEventListener("pointermove", handlePointer, { passive: true });

    document.documentElement.addEventListener("pointerleave", resetPointer);

    window.addEventListener("blur", resetPointer);

    return () => {
      window.removeEventListener("pointermove", handlePointer);

      document.documentElement.removeEventListener(
        "pointerleave",
        resetPointer,
      );

      window.removeEventListener("blur", resetPointer);
    };
  }, [interactive, reducedMotion]);

  /* Pause when outside viewport */

  useEffect(() => {
    const element = containerRef.current;

    if (!element || !("IntersectionObserver" in window)) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
      },
      {
        threshold: 0.01,
      },
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={[
        "mx-cinematic-background",
        lightTheme ? "light" : "dark",
        shouldAnimate ? "animated" : "paused",
        className,
      ].join(" ")}
      style={{
        opacity: Math.max(0, Math.min(1, opacity)),
      }}
    >
      {/* Background gradient */}

      <div className="mx-cinematic-gradient" />

      {/* Perspective grid */}

      <div className="mx-cinematic-grid" />

      {/* Ambient orange lighting */}

      <div className="mx-cinematic-glow glow-one" />

      <div className="mx-cinematic-glow glow-two" />

      {/* Actual WebGL canvas */}

      <div className="mx-cinematic-canvas">
        <BackgroundErrorBoundary onError={onError}>
          <Canvas
            camera={{
              position: [0, 0, 12],
              fov: 48,
              near: 0.1,
              far: 100,
            }}
            dpr={[1, qualitySettings.dpr]}
            frameloop={shouldAnimate ? "always" : "demand"}
            gl={{
              alpha: true,
              antialias: quality !== "low",
              powerPreference: "low-power",
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.2,
            }}
            fallback={<div className="mx-cinematic-fallback" />}
          >
            <Suspense fallback={null}>
              <CinematicScene
                quality={qualitySettings}
                animated={shouldAnimate}
                interactive={interactive}
                pointer={pointer}
                lightTheme={lightTheme}
              />
            </Suspense>
          </Canvas>
        </BackgroundErrorBoundary>
      </div>

      {/* Atmospheric overlays */}

      <div className="mx-cinematic-vignette" />

      <div className="mx-cinematic-noise" />

      <div className="mx-cinematic-scanline" />

      <div className="mx-cinematic-edge-fade" />
    </div>
  );
}
