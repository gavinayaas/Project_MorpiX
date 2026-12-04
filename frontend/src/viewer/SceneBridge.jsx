import { useEffect, useRef } from "react";
import { useThree, useFrame } from "@react-three/fiber";

export default function SceneBridge({ model, onReady, onFrame }) {
  const camera = useThree((state) => state.camera);
  const controls = useThree((state) => state.controls);
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const invalidate = useThree((state) => state.invalidate);

  const readyRef = useRef(onReady);
  const frameRef = useRef(onFrame);

  readyRef.current = onReady;
  frameRef.current = onFrame;

  useEffect(() => {
    if (!model || !camera || !controls) return;

    readyRef.current?.({
      model,
      camera,
      controls,
      gl,
      scene,
      invalidate,
    });

    return () => {
      readyRef.current?.(null);
    };
  }, [model, camera, controls, gl, scene, invalidate]);

  useFrame((state, delta) => {
    frameRef.current?.(state, delta);
  });

  return null;
}
