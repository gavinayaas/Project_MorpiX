import { Suspense, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import {
  useGLTF,
  Center,
  OrbitControls,
  ContactShadows,
  Float,
  Environment,
  Lightformer,
} from "@react-three/drei";

import {
  Pause,
  Play,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const exhibits = [
  {
    name: "The Observatory",
    type: "Precision engineering",
    url: "/models/household/Telescope.glb",
  },
  {
    name: "The Golden Hour",
    type: "Industrial design",
    url: "/models/household/Grandfathers Clock.glb",
  },
  {
    name: "The Atlas",
    type: "World exploration",
    url: "/models/household/Globe.glb",
  },
];

// ORIGINAL 3D MODEL

function Exhibit({ url, playing }) {
  const { scene } = useGLTF(url);
  const group = useRef();

  const { model, modelScale } = useMemo(() => {
    const clonedScene = scene.clone(true);

    clonedScene.updateMatrixWorld(true);

    // Calculate actual model dimensions
    const boundingBox = new THREE.Box3().setFromObject(
      clonedScene
    );

    const size = new THREE.Vector3();

    boundingBox.getSize(size);

    const maxDimension = Math.max(
      size.x,
      size.y,
      size.z
    );

    // Target size for each model
    let targetSize = 2.8;

    if (url.includes("Telescope")) {
      targetSize = 3.2;
    } else if (url.includes("Clock")) {
      targetSize = 2.9;
    } else if (url.includes("Globe")) {
      targetSize = 2.7;
    }

    const scale =
      maxDimension > 0
        ? targetSize / maxDimension
        : 1;

    return {
      model: clonedScene,
      modelScale: scale,
    };
  }, [scene, url]);

  useFrame((_, delta) => {
    if (playing && group.current) {
      group.current.rotation.y += delta * 0.25;
    }
  });

  return (
    <Float
      speed={playing ? 1.4 : 0}
      rotationIntensity={0}
      floatIntensity={playing ? 0.15 : 0}
    >
      <group ref={group}>
        <group scale={modelScale}>
          <Center>
            <primitive object={model} />
          </Center>
        </group>
      </group>
    </Float>
  );
}

// ORIGINAL GOLDEN ORBIT

function GoldenOrbit({ playing }) {
  const orbit = useRef();

  useFrame((state) => {
    if (playing && orbit.current) {
      orbit.current.rotation.z =
        Math.sin(state.clock.elapsedTime * 0.3) * 0.2;
    }
  });

  return (
    <group ref={orbit} rotation={[0.65, 0.3, -0.3]}>
      <mesh>
        <torusGeometry args={[2.1, 0.012, 16, 180]} />

        <meshStandardMaterial
          color="#ffd29a"
          emissive="#ffac42"
          emissiveIntensity={4}
          toneMapped={false}
        />
      </mesh>

      <mesh>
        <torusGeometry args={[2.14, 0.035, 16, 180]} />

        <meshBasicMaterial
          color="#ffbd65"
          transparent
          opacity={0.08}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

// ORIGINAL EXHIBITION STAGE

function ExhibitionScene({ model, playing }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{
        position: [4, 2.2, 6],
        fov: 42,
      }}
      gl={{
        alpha: true,
        antialias: true,
      }}
      fallback={
        <div className="gold-scene-fallback" />
      }
    >
      <ambientLight intensity={0.6} />

      <spotLight
        position={[4, 7, 4]}
        color="#ffe0b0"
        intensity={80}
        angle={0.55}
        penumbra={1}
        castShadow
      />

      <pointLight
        position={[-4, 2, -2]}
        color="#ff9a36"
        intensity={25}
      />

      <directionalLight
        position={[0, 3, -5]}
        color="#ffe5bc"
        intensity={2}
      />

      <Environment resolution={256}>
        <Lightformer
          intensity={3}
          position={[0, 5, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[10, 10, 1]}
        />

        <Lightformer
          intensity={2}
          color="#e9b678"
          position={[5, 2, 2]}
          scale={[4, 6, 1]}
        />
      </Environment>

      <Suspense fallback={null}>
        <group position={[0, 0.2, 0]}>
          <Exhibit
            key={model.url}
            url={model.url}
            playing={playing}
          />

          <GoldenOrbit playing={playing} />
        </group>
      </Suspense>

      {/* ORIGINAL CIRCULAR PLATFORM */}

      <mesh
        position={[0, -1.55, 0]}
        receiveShadow
      >
        <cylinderGeometry
          args={[1.8, 2, 0.35, 96]}
        />

        <meshStandardMaterial
          color="#34241b"
          metalness={0.75}
          roughness={0.24}
        />
      </mesh>

      <ContactShadows
        position={[0, -1.35, 0]}
        opacity={0.7}
        scale={8}
        blur={2.5}
        far={5}
      />

      <OrbitControls
        enablePan={false}
        enableZoom={false}
        enableDamping
        minPolarAngle={0.7}
        maxPolarAngle={1.7}
      />
    </Canvas>
  );
}

// DASHBOARD EXHIBITION COMPONENT

export default function DashboardScene() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);

  const model = exhibits[index];

  function changeExhibit(direction) {
    setIndex(
      (current) =>
        (current + direction + exhibits.length) %
        exhibits.length
    );
  }

  return (
    <div className="mxdb-exhibition-stage">

      {/* Architectural background */}

      <div className="mxdb-stage-architecture">
        <div className="mxdb-stage-arch mxdb-stage-arch-one" />
        <div className="mxdb-stage-arch mxdb-stage-arch-two" />

        <div className="mxdb-stage-column mxdb-stage-column-left" />
        <div className="mxdb-stage-column mxdb-stage-column-right" />

        <div className="mxdb-stage-floor" />
        <div className="mxdb-stage-light" />
      </div>

      {/* Original 3D exhibition */}

      <div className="mxdb-stage-canvas">
        <ExhibitionScene
          model={model}
          playing={playing}
        />
      </div>

      {/* Model information and controls */}

      <div className="mxdb-stage-caption">
        <div className="mxdb-stage-info">
          <span>
            FEATURED EXHIBIT / 0{index + 1}
          </span>

          <h3>{model.name}</h3>

          <p>{model.type}</p>
        </div>

        <div className="mxdb-stage-controls">
          <button
            type="button"
            onClick={() => changeExhibit(-1)}
            aria-label="Previous exhibit"
          >
            <ChevronLeft size={19} />
          </button>

          <button
            type="button"
            onClick={() => setPlaying(!playing)}
            aria-label={playing ? "Pause" : "Play"}
          >
            {playing ? (
              <Pause size={17} />
            ) : (
              <Play size={17} />
            )}
          </button>

          <button
            type="button"
            onClick={() => changeExhibit(1)}
            aria-label="Next exhibit"
          >
            <ChevronRight size={19} />
          </button>
        </div>
      </div>
    </div>
  );
}