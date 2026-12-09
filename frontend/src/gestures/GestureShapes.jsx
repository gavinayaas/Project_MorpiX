import { useRef } from "react";
import { useFrame } from "@react-three/fiber";

function Shape({ item }) {
  const meshRef = useRef(null);
  const animationRef = useRef(0);

  useFrame((_, delta) => {
    if (!meshRef.current) return;

    animationRef.current = Math.min(
      1,
      animationRef.current + delta * 3
    );

    const progress =
      1 - Math.pow(1 - animationRef.current, 3);

    meshRef.current.scale.setScalar(
      Math.max(0.001, item.size * progress)
    );
  });

  return (
    <mesh
      ref={meshRef}
      position={item.position}
      castShadow
      receiveShadow
    >
      {item.type === "cube" && (
        <boxGeometry args={[1, 1, 1]} />
      )}

      {item.type === "sphere" && (
        <sphereGeometry args={[0.65, 48, 48]} />
      )}

      {item.type === "cone" && (
        <coneGeometry args={[0.6, 1.4, 48]} />
      )}

      {item.type === "cylinder" && (
        <cylinderGeometry
          args={[0.5, 0.5, 1.4, 48]}
        />
      )}

      {item.type === "torus" && (
        <torusGeometry
          args={[0.55, 0.18, 24, 64]}
        />
      )}

      <meshStandardMaterial
        color={item.color}
        metalness={0.35}
        roughness={0.3}
      />
    </mesh>
  );
}

export default function GestureShapes({ shapes = [] }) {
  return (
    <group>
      {shapes.map(item => (
        <Shape
          key={item.id}
          item={item}
        />
      ))}
    </group>
  );
}
