import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Environment,
  Lightformer,
  Float,
  OrbitControls,
  Sparkles,
} from "@react-three/drei";
import * as THREE from "three";

function EnergyCore() {
  const core = useRef();
  const rings = useRef();
  const crystals = useRef();

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();

    core.current.rotation.y += delta * 0.18;
    core.current.rotation.x = Math.sin(t * 0.4) * 0.15;

    rings.current.rotation.y += delta * 0.09;
    rings.current.rotation.z = Math.sin(t * 0.3) * 0.2;

    crystals.current.rotation.y -= delta * 0.12;
  });

  return (
    <Float speed={1.4} floatIntensity={0.5}>
      <group>
        <group ref={core}>
          <mesh>
            <icosahedronGeometry args={[1.35, 2]} />
            <meshPhysicalMaterial
              color="#087e94"
              metalness={0.85}
              roughness={0.12}
              clearcoat={1}
              emissive="#004b60"
              emissiveIntensity={0.6}
              envMapIntensity={2}
              flatShading
            />
          </mesh>

          <mesh scale={1.012}>
            <icosahedronGeometry args={[1.35, 2]} />
            <meshBasicMaterial
              color="#7efaff"
              wireframe
              transparent
              opacity={0.38}
            />
          </mesh>

          <mesh scale={1.12}>
            <icosahedronGeometry args={[1.35, 1]} />
            <meshBasicMaterial
              color="#00eaff"
              wireframe
              transparent
              opacity={0.12}
            />
          </mesh>
        </group>

        <group ref={rings}>
          {[0, 1, 2].map((i) => (
            <group key={i} rotation={[0.6 + i * 0.85, i * 0.65, i * 0.4]}>
              <mesh>
                <torusGeometry args={[2.05 + i * 0.25, 0.075, 24, 160]} />
                <meshPhysicalMaterial
                  color="#b7dce4"
                  metalness={1}
                  roughness={0.16}
                  clearcoat={1}
                />
              </mesh>

              <mesh>
                <torusGeometry args={[2.05 + i * 0.25, 0.025, 12, 160]} />
                <meshBasicMaterial color="#42efff" />
              </mesh>

              <mesh position={[2.05 + i * 0.25, 0, 0]}>
                <sphereGeometry args={[0.1, 24, 24]} />
                <meshStandardMaterial
                  color="#c8ffff"
                  emissive="#00dfff"
                  emissiveIntensity={3}
                />
              </mesh>
            </group>
          ))}
        </group>

        <group ref={crystals}>
          {Array.from({ length: 12 }, (_, i) => {
            const angle = (i / 12) * Math.PI * 2;

            return (
              <mesh
                key={i}
                position={[
                  Math.cos(angle) * 2.85,
                  Math.sin(i * 2.3) * 0.8,
                  Math.sin(angle) * 2.85,
                ]}
                rotation={[i, i * 0.4, i * 0.8]}
              >
                <octahedronGeometry args={[0.09 + (i % 3) * 0.04]} />
                <meshPhysicalMaterial
                  color="#7cecff"
                  metalness={0.9}
                  roughness={0.12}
                  emissive="#006c80"
                  emissiveIntensity={0.6}
                />
              </mesh>
            );
          })}
        </group>

        <Sparkles
          count={100}
          scale={7}
          size={1.7}
          speed={0.3}
          color="#82faff"
          opacity={0.65}
        />
      </group>
    </Float>
  );
}

export default function HeroScene() {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{
        position: [0, 1.2, 11],
        fov: 42,
      }}
      gl={{
        alpha: true,
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.2,
      }}
    >
      <ambientLight intensity={0.7} />

      <directionalLight position={[4, 6, 5]} intensity={3} color="#dcffff" />

      <pointLight
        position={[-4, -1, 3]}
        color="#00dfff"
        intensity={35}
        distance={12}
      />

      <Environment resolution={128}>
        <Lightformer
          intensity={4}
          position={[0, 5, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[10, 5, 1]}
        />

        <Lightformer
          color="#00e5ff"
          intensity={4}
          position={[-5, 0, 0]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[8, 4, 1]}
        />

        <Lightformer
          intensity={3}
          position={[5, 2, 2]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[6, 2, 1]}
        />
      </Environment>

      <EnergyCore />

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        enableDamping
        rotateSpeed={0.5}
      />
    </Canvas>
  );
}
