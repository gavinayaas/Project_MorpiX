import {
  Suspense,
  Component,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useFrame, useThree } from "@react-three/fiber";

import { Environment, useHelper } from "@react-three/drei";

import {
  Color,
  CanvasTexture,
  DirectionalLightHelper,
  PointLightHelper,
  PCFSoftShadowMap,
  SRGBColorSpace,
  LinearFilter,
  Vector3,
  MathUtils,
} from "three";

import {
  DEFAULT_LIGHTING_SETTINGS,
  TONE_MAPPING_OPTIONS,
} from "./useStudioLighting";

/* =========================================
   MORPHIX — REAL-TIME LIGHTING STUDIO
========================================= */

const ORIGIN = [0, 0, 0];

/* =========================================
   ENVIRONMENT ERROR BOUNDARY
========================================= */

class EnvironmentBoundary extends Component {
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
    this.props.onError?.(error.message || "Environment loading failed.");
  }

  render() {
    if (this.state.failed) {
      return null;
    }

    return this.props.children;
  }
}

/* =========================================
   REDUCED MOTION SUPPORT
========================================= */

function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");

    const handleChange = (event) => {
      setReduced(event.matches);
    };

    query.addEventListener("change", handleChange);

    return () => {
      query.removeEventListener("change", handleChange);
    };
  }, []);

  return reduced;
}

/* =========================================
   RENDERER CONFIGURATION
========================================= */

function RendererConfiguration({ settings }) {
  const { gl, invalidate } = useThree();

  useEffect(() => {
    const previous = {
      toneMapping: gl.toneMapping,
      exposure: gl.toneMappingExposure,
      shadowEnabled: gl.shadowMap.enabled,
      shadowType: gl.shadowMap.type,
    };

    return () => {
      gl.toneMapping = previous.toneMapping;

      gl.toneMappingExposure = previous.exposure;

      gl.shadowMap.enabled = previous.shadowEnabled;

      gl.shadowMap.type = previous.shadowType;

      gl.shadowMap.needsUpdate = true;

      invalidate();
    };
  }, [gl, invalidate]);

  useEffect(() => {
    const toneMapping = TONE_MAPPING_OPTIONS.find(
      (option) => option.id === settings.toneMapping,
    );

    if (toneMapping) {
      gl.toneMapping = toneMapping.value;
    }

    gl.toneMappingExposure = settings.exposure;

    gl.shadowMap.enabled = settings.enabled && settings.shadowsEnabled;

    gl.shadowMap.type = PCFSoftShadowMap;

    gl.shadowMap.needsUpdate = true;

    invalidate();
  }, [
    gl,
    invalidate,
    settings.enabled,
    settings.exposure,
    settings.toneMapping,
    settings.shadowsEnabled,
  ]);

  return null;
}

/* =========================================
   GRADIENT BACKGROUND TEXTURE
========================================= */

function createGradientTexture(startColor, endColor) {
  const canvas = document.createElement("canvas");

  canvas.width = 256;
  canvas.height = 256;

  const context = canvas.getContext("2d");

  if (!context) {
    return null;
  }

  const gradient = context.createLinearGradient(0, 0, 256, 256);

  gradient.addColorStop(0, startColor);
  gradient.addColorStop(1, endColor);

  context.fillStyle = gradient;

  context.fillRect(0, 0, canvas.width, canvas.height);

  const texture = new CanvasTexture(canvas);

  texture.colorSpace = SRGBColorSpace;

  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;

  texture.generateMipmaps = false;

  texture.needsUpdate = true;

  return texture;
}

/* =========================================
   SCENE BACKGROUND
========================================= */

function SceneBackground({ settings, environmentVisible }) {
  const { scene, gl, invalidate } = useThree();

  useEffect(() => {
    const previousBackground = scene.background;

    const previousAlpha = gl.getClearAlpha();

    const previousClearColor = gl.getClearColor(new Color());

    let gradientTexture = null;

    if (environmentVisible) {
      return;
    }

    if (settings.backgroundMode === "transparent") {
      scene.background = null;

      gl.setClearColor("#000000", 0);
    } else if (settings.backgroundMode === "gradient") {
      gradientTexture = createGradientTexture(
        settings.backgroundGradientStart,
        settings.backgroundGradientEnd,
      );

      scene.background = gradientTexture || new Color(settings.backgroundColor);

      gl.setClearAlpha(1);
    } else {
      scene.background = new Color(settings.backgroundColor);

      gl.setClearAlpha(1);
    }

    invalidate();

    return () => {
      scene.background = previousBackground;

      gl.setClearColor(previousClearColor, previousAlpha);

      gradientTexture?.dispose();

      invalidate();
    };
  }, [
    scene,
    gl,
    invalidate,
    environmentVisible,
    settings.backgroundMode,
    settings.backgroundColor,
    settings.backgroundGradientStart,
    settings.backgroundGradientEnd,
  ]);

  return null;
}

/* =========================================
   SMOOTH DIRECTIONAL LIGHT
========================================= */

function StudioDirectionalLight({
  enabled,
  color,
  intensity,
  position,
  target = ORIGIN,
  castShadow = false,
  shadowQuality = 1024,
  shadowBias = -0.0001,
  shadowNormalBias = 0.02,
  shadowRadius = 3,
  shadowRange = 10,
  animated = false,
  animationSpeed = 0.35,
  animationRadius = 6,
  phase = 0,
  showHelper = false,
}) {
  const lightRef = useRef(null);
  const targetRef = useRef(null);

  const timeRef = useRef(0);

  const reducedMotion = useReducedMotion();

  const targetPosition = useMemo(() => new Vector3(), []);

  const targetColor = useMemo(() => new Color(color), [color]);

  const { invalidate } = useThree();

  useHelper(
    showHelper && enabled ? lightRef : false,
    DirectionalLightHelper,
    0.7,
    color,
  );

  useEffect(() => {
    const light = lightRef.current;

    if (!light || !targetRef.current) {
      return;
    }

    light.target = targetRef.current;

    light.target.updateMatrixWorld();

    invalidate();
  }, [invalidate, target]);

  /* Update shadow resources only when needed */

  useEffect(() => {
    const light = lightRef.current;

    if (!light) return;

    const shadow = light.shadow;

    if (
      shadow.mapSize.width !== shadowQuality ||
      shadow.mapSize.height !== shadowQuality
    ) {
      shadow.mapSize.set(shadowQuality, shadowQuality);

      if (shadow.map) {
        shadow.map.dispose();
        shadow.map = null;
      }
    }

    shadow.bias = shadowBias;

    shadow.normalBias = shadowNormalBias;

    shadow.radius = shadowRadius;

    shadow.camera.left = -shadowRange;
    shadow.camera.right = shadowRange;

    shadow.camera.top = shadowRange;
    shadow.camera.bottom = -shadowRange;

    shadow.camera.near = 0.1;

    shadow.camera.far = Math.max(50, shadowRange * 8);

    shadow.camera.updateProjectionMatrix();

    shadow.needsUpdate = true;

    invalidate();
  }, [
    shadowQuality,
    shadowBias,
    shadowNormalBias,
    shadowRadius,
    shadowRange,
    invalidate,
  ]);

  /* Smooth light transitions */

  useFrame((state, delta) => {
    const light = lightRef.current;

    if (!light) return;

    const smooth = reducedMotion ? 1 : 1 - Math.exp(-7 * delta);

    const desiredIntensity = enabled ? intensity : 0;

    light.intensity = MathUtils.lerp(light.intensity, desiredIntensity, smooth);

    if (Math.abs(light.intensity - desiredIntensity) < 0.001) {
      light.intensity = desiredIntensity;
    }

    light.color.lerp(targetColor, smooth);

    targetPosition.set(position[0], position[1], position[2]);

    if (enabled && animated && !reducedMotion) {
      timeRef.current += delta * animationSpeed;

      const angle = timeRef.current + phase;

      targetPosition.x = target[0] + Math.cos(angle) * animationRadius;

      targetPosition.z = target[2] + Math.sin(angle) * animationRadius;

      targetPosition.y = position[1] + Math.sin(angle * 0.5) * 0.6;
    }

    light.position.lerp(targetPosition, smooth);

    if (light.position.distanceToSquared(targetPosition) < 0.000001) {
      light.position.copy(targetPosition);
    }

    const changing =
      Math.abs(light.intensity - desiredIntensity) > 0.001 ||
      light.position.distanceToSquared(targetPosition) > 0.000001 ||
      Math.abs(light.color.r - targetColor.r) > 0.001 ||
      Math.abs(light.color.g - targetColor.g) > 0.001 ||
      Math.abs(light.color.b - targetColor.b) > 0.001;

    if (changing || (enabled && animated && !reducedMotion)) {
      state.invalidate();
    }
  });

  return (
    <>
      <object3D ref={targetRef} position={target} />

      <directionalLight
        ref={lightRef}
        position={position}
        color={color}
        intensity={enabled ? intensity : 0}
        castShadow={enabled && castShadow}
      />
    </>
  );
}

/* =========================================
   ANIMATED POINT LIGHT
========================================= */

function StudioPointLight({
  enabled,
  color,
  intensity,
  position,
  distance,
  decay,
  animated,
  animationSpeed,
  animationRadius,
  showHelper,
  target = ORIGIN,
}) {
  const lightRef = useRef(null);
  const timeRef = useRef(0);

  const reducedMotion = useReducedMotion();

  const targetPosition = useMemo(() => new Vector3(), []);

  const targetColor = useMemo(() => new Color(color), [color]);

  useHelper(
    showHelper && enabled ? lightRef : false,
    PointLightHelper,
    0.25,
    color,
  );

  useFrame((state, delta) => {
    const light = lightRef.current;

    if (!light) return;

    const smooth = reducedMotion ? 1 : 1 - Math.exp(-8 * delta);

    const desiredIntensity = enabled ? intensity : 0;

    light.intensity = MathUtils.lerp(light.intensity, desiredIntensity, smooth);

    light.color.lerp(targetColor, smooth);

    targetPosition.set(position[0], position[1], position[2]);

    if (enabled && animated && !reducedMotion) {
      timeRef.current += delta * animationSpeed;

      const angle = timeRef.current;

      targetPosition.x = target[0] + Math.cos(angle) * animationRadius;

      targetPosition.z = target[2] + Math.sin(angle) * animationRadius;

      targetPosition.y = position[1] + Math.sin(angle * 2) * 0.5;
    }

    light.position.lerp(targetPosition, smooth);

    if (Math.abs(light.intensity - desiredIntensity) < 0.001) {
      light.intensity = desiredIntensity;
    }

    const changing =
      Math.abs(light.intensity - desiredIntensity) > 0.001 ||
      light.position.distanceToSquared(targetPosition) > 0.000001 ||
      Math.abs(light.color.r - targetColor.r) > 0.001 ||
      Math.abs(light.color.g - targetColor.g) > 0.001 ||
      Math.abs(light.color.b - targetColor.b) > 0.001;

    if (changing || (enabled && animated && !reducedMotion)) {
      state.invalidate();
    }
  });

  return (
    <pointLight
      ref={lightRef}
      color={color}
      intensity={enabled ? intensity : 0}
      position={position}
      distance={distance}
      decay={decay}
      castShadow={false}
    />
  );
}

/* =========================================
   HDRI ENVIRONMENT
========================================= */

function StudioEnvironment({ settings, onReady }) {
  const { scene, invalidate } = useThree();

  const rotation = MathUtils.degToRad(settings.environmentRotation);

  useEffect(() => {
    const previous = {
      intensity: scene.environmentIntensity,

      rotation: scene.environmentRotation?.clone(),

      backgroundRotation: scene.backgroundRotation?.clone(),

      blur: scene.backgroundBlurriness,
    };

    return () => {
      if (previous.intensity !== undefined) {
        scene.environmentIntensity = previous.intensity;
      }

      if (previous.rotation && scene.environmentRotation) {
        scene.environmentRotation.copy(previous.rotation);
      }

      if (previous.backgroundRotation && scene.backgroundRotation) {
        scene.backgroundRotation.copy(previous.backgroundRotation);
      }

      if (previous.blur !== undefined) {
        scene.backgroundBlurriness = previous.blur;
      }

      invalidate();
    };
  }, [scene, invalidate]);

  useEffect(() => {
    if ("environmentIntensity" in scene) {
      scene.environmentIntensity = settings.environmentIntensity;
    }

    scene.environmentRotation?.set(0, rotation, 0);

    scene.backgroundRotation?.set(0, rotation, 0);

    if ("backgroundBlurriness" in scene) {
      scene.backgroundBlurriness = settings.environmentBlur;
    }

    invalidate();
  }, [
    scene,
    rotation,
    settings.environmentIntensity,
    settings.environmentBlur,
    invalidate,
  ]);

  useEffect(() => {
    onReady?.();
  }, [onReady]);

  return (
    <Environment
      preset={settings.environmentPreset}
      background={settings.environmentBackground}
      blur={settings.environmentBlur}
      environmentIntensity={settings.environmentIntensity}
      environmentRotation={[0, rotation, 0]}
      backgroundRotation={[0, rotation, 0]}
    />
  );
}

/* =========================================
   PROFESSIONAL STUDIO GROUND
========================================= */

function StudioGround({
  enabled,
  color,
  opacity,
  size,
  height,
  shadowsEnabled,
  target = ORIGIN,
}) {
  if (!enabled) return null;

  return (
    <group position={[target[0], height, target[2]]}>
      {/* Transparent studio floor */}

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow={shadowsEnabled}
        raycast={() => null}
      >
        <planeGeometry args={[size, size]} />

        <meshStandardMaterial
          color={color}
          roughness={0.92}
          metalness={0}
          transparent
          opacity={opacity}
          depthWrite={false}
        />
      </mesh>

      {/* Dedicated shadow-catching surface */}

      {shadowsEnabled && (
        <mesh
          position={[0, 0.002, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
          renderOrder={1}
          raycast={() => null}
        >
          <planeGeometry args={[size, size]} />

          <shadowMaterial
            transparent
            opacity={Math.min(0.65, opacity + 0.15)}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}

/* =========================================
   MODEL SHADOW CONFIGURATION
========================================= */

function ModelShadowConfiguration({ model, enabled }) {
  const { invalidate } = useThree();

  useEffect(() => {
    if (!model) return;

    const previous = [];

    model.traverse((object) => {
      if (!object.isMesh) return;

      previous.push({
        object,
        castShadow: object.castShadow,
        receiveShadow: object.receiveShadow,
      });

      object.castShadow = enabled;
      object.receiveShadow = enabled;
    });

    invalidate();

    return () => {
      previous.forEach((item) => {
        item.object.castShadow = item.castShadow;

        item.object.receiveShadow = item.receiveShadow;
      });

      invalidate();
    };
  }, [model, enabled, invalidate]);

  return null;
}

/* =========================================
   FALLBACK LIGHTING
========================================= */

function FallbackLighting() {
  return (
    <>
      <ambientLight intensity={0.65} color="#ffffff" />

      <directionalLight position={[4, 6, 5]} intensity={2} color="#ffffff" />

      <directionalLight
        position={[-4, 2, -3]}
        intensity={0.8}
        color="#dceaff"
      />
    </>
  );
}

/* =========================================
   MAIN STUDIO LIGHTING LAYER
========================================= */

export default function StudioLightingLayer({
  settings: suppliedSettings = DEFAULT_LIGHTING_SETTINGS,

  model = null,

  target = ORIGIN,

  shadowRange = 10,

  onEnvironmentError,

  onEnvironmentReady,
}) {
  const settings = useMemo(
    () => ({
      ...DEFAULT_LIGHTING_SETTINGS,
      ...suppliedSettings,
    }),
    [suppliedSettings],
  );

  const [failedEnvironment, setFailedEnvironment] = useState(null);

  const enabled = settings.enabled;

  const shadowsEnabled = enabled && settings.shadowsEnabled;

  const environmentActive =
    enabled &&
    settings.environmentEnabled &&
    failedEnvironment !== settings.environmentPreset;

  const environmentVisible =
    environmentActive && settings.environmentBackground;

  const showHelpers = enabled && settings.showLightHelpers;

  const animated = enabled && settings.animatedLighting;

  const sharedDirectionalProps = {
    target,

    shadowQuality: settings.shadowQuality,

    shadowBias: settings.shadowBias,

    shadowNormalBias: settings.shadowNormalBias,

    shadowRadius: settings.shadowRadius,

    shadowRange,

    animated,

    animationSpeed: settings.animationSpeed,

    animationRadius: settings.animationRadius,

    showHelper: showHelpers,
  };

  useEffect(() => {
    setFailedEnvironment(null);
  }, [settings.environmentPreset, settings.environmentEnabled, enabled]);

  return (
    <>
      {/* Renderer and exposure */}

      <RendererConfiguration settings={settings} />

      {/* Solid, gradient or transparent background */}

      <SceneBackground
        settings={settings}
        environmentVisible={environmentVisible}
      />

      {/* Model shadow properties */}

      <ModelShadowConfiguration model={model} enabled={shadowsEnabled} />

      {/* Basic lighting when studio mode is off */}

      {!enabled && <FallbackLighting />}

      {enabled && (
        <>
          {/* Ambient illumination */}

          <ambientLight
            color={settings.ambientColor}
            intensity={settings.ambientEnabled ? settings.ambientIntensity : 0}
          />

          {/* Sky and ground illumination */}

          <hemisphereLight
            color={settings.hemisphereSkyColor}
            groundColor={settings.hemisphereGroundColor}
            intensity={
              settings.hemisphereEnabled ? settings.hemisphereIntensity : 0
            }
          />

          {/* Primary key light */}

          <StudioDirectionalLight
            {...sharedDirectionalProps}
            enabled={settings.keyEnabled}
            color={settings.keyColor}
            intensity={settings.keyIntensity}
            position={settings.keyPosition}
            castShadow={shadowsEnabled}
            phase={0}
          />

          {/* Secondary fill light */}

          <StudioDirectionalLight
            {...sharedDirectionalProps}
            enabled={settings.fillEnabled}
            color={settings.fillColor}
            intensity={settings.fillIntensity}
            position={settings.fillPosition}
            castShadow={false}
            phase={(Math.PI * 2) / 3}
          />

          {/* Cinematic rim light */}

          <StudioDirectionalLight
            {...sharedDirectionalProps}
            enabled={settings.rimEnabled}
            color={settings.rimColor}
            intensity={settings.rimIntensity}
            position={settings.rimPosition}
            castShadow={false}
            phase={(Math.PI * 4) / 3}
          />

          {/* Local point illumination */}

          <StudioPointLight
            enabled={settings.pointEnabled}
            color={settings.pointColor}
            intensity={settings.pointIntensity}
            position={settings.pointPosition}
            distance={settings.pointDistance}
            decay={settings.pointDecay}
            animated={animated}
            animationSpeed={settings.animationSpeed}
            animationRadius={settings.animationRadius}
            showHelper={showHelpers}
            target={target}
          />

          {/* HDRI reflections */}

          {environmentActive && (
            <EnvironmentBoundary
              key={settings.environmentPreset}
              onError={(message) => {
                setFailedEnvironment(settings.environmentPreset);

                onEnvironmentError?.(message);
              }}
            >
              <Suspense fallback={null}>
                <StudioEnvironment
                  settings={settings}
                  onReady={onEnvironmentReady}
                />
              </Suspense>
            </EnvironmentBoundary>
          )}

          {/* Studio floor and shadows */}

          <StudioGround
            enabled={settings.groundEnabled}
            color={settings.groundColor}
            opacity={settings.groundOpacity}
            size={settings.groundSize}
            height={settings.groundHeight}
            shadowsEnabled={shadowsEnabled}
            target={target}
          />
        </>
      )}
    </>
  );
}
