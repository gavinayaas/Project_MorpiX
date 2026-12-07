import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { Box, ArrowLeft } from "lucide-react";

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

import "../styles/Auth.css";

function AuthScene() {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;

    if (!mount) return;

    let frameId;
    let authModel = null;
    let mixer = null;
    let disposed = false;

    // =========================================
    // SCENE
    // =========================================

    const scene = new THREE.Scene();

    scene.background = new THREE.Color("#080808");

    // =========================================
    // CAMERA
    // =========================================

    const camera = new THREE.PerspectiveCamera(
      38,
      mount.clientWidth / Math.max(mount.clientHeight, 1),
      0.1,
      500
    );

    camera.position.set(13, 10, 18);
    camera.lookAt(0, 2.5, 0);

    // =========================================
    // RENDERER
    // =========================================

    let renderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch (error) {
      console.error("WebGL initialization failed:", error);
      return;
    }

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, 1.75)
    );

    renderer.setSize(
      mount.clientWidth,
      mount.clientHeight
    );

    renderer.shadowMap.enabled = true;

    renderer.shadowMap.type =
      THREE.PCFSoftShadowMap;

    renderer.toneMapping =
      THREE.ACESFilmicToneMapping;

    renderer.toneMappingExposure = 1.15;

    renderer.outputColorSpace =
      THREE.SRGBColorSpace;

    mount.appendChild(renderer.domElement);

    // =========================================
    // ENVIRONMENT REFLECTIONS
    // =========================================

    const pmrem = new THREE.PMREMGenerator(renderer);

    const room = new RoomEnvironment();

    const environment = pmrem.fromScene(
      room,
      0.04
    );

    scene.environment = environment.texture;

    room.dispose();

    // =========================================
    // LIGHTING
    // =========================================

    const ambientLight = new THREE.AmbientLight(
      "#ffffff",
      0.65
    );

    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(
      "#fff0d6",
      3.5
    );

    mainLight.position.set(-8, 15, 10);

    mainLight.castShadow = true;

    mainLight.shadow.mapSize.set(2048, 2048);

    mainLight.shadow.camera.left = -20;
    mainLight.shadow.camera.right = 20;
    mainLight.shadow.camera.top = 20;
    mainLight.shadow.camera.bottom = -20;
    mainLight.shadow.camera.far = 100;

    mainLight.shadow.bias = -0.0002;

    scene.add(mainLight);

    const goldLight = new THREE.PointLight(
      "#ffc46b",
      85,
      45,
      2
    );

    goldLight.position.set(-6, 4, 5);

    scene.add(goldLight);

    const rimLight = new THREE.PointLight(
      "#ffe3ad",
      65,
      40,
      2
    );

    rimLight.position.set(-5, 8, -8);

    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(
      "#ffffff",
      1.2
    );

    fillLight.position.set(10, 5, 8);

    scene.add(fillLight);

    // =========================================
    // POST PROCESSING
    // =========================================

    const composer = new EffectComposer(renderer);

    const renderPass = new RenderPass(
      scene,
      camera
    );

    composer.addPass(renderPass);

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(
        mount.clientWidth,
        mount.clientHeight
      ),
      0.45,
      0.35,
      0.9
    );

    composer.addPass(bloomPass);

    const outputPass = new OutputPass();

    composer.addPass(outputPass);

    // =========================================
    // MODEL LOADING
    // =========================================

    const loader = new GLTFLoader();

    const modelGroup = new THREE.Group();

    scene.add(modelGroup);

    const cameraTarget = new THREE.Vector3(
      0,
      2.5,
      0
    );

    const baseCameraPosition =
      new THREE.Vector3(13, 10, 18);

    function disposeModel(model) {
      const geometries = new Set();
      const materials = new Set();
      const textures = new Set();

      model.traverse((object) => {
        if (object.geometry) {
          geometries.add(object.geometry);
        }

        if (object.material) {
          const list = Array.isArray(object.material)
            ? object.material
            : [object.material];

          list.forEach((material) => {
            materials.add(material);

            Object.values(material).forEach((value) => {
              if (value?.isTexture) {
                textures.add(value);
              }
            });
          });
        }
      });

      geometries.forEach((geometry) => {
        geometry.dispose();
      });

      materials.forEach((material) => {
        material.dispose();
      });

      textures.forEach((texture) => {
        texture.dispose();
      });
    }

    loader.load(
      "/models/auth-scene.glb",

      (gltf) => {
        if (disposed) {
          disposeModel(gltf.scene);
          return;
        }

        authModel = gltf.scene;

        authModel.traverse((object) => {
          if (!object.isMesh) return;

          object.castShadow = true;
          object.receiveShadow = true;

          const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];

          materials.forEach((material) => {
            if (!material) return;

            if ("envMapIntensity" in material) {
              material.envMapIntensity = 1.5;
            }

            material.needsUpdate = true;
          });
        });

        // Normalize model dimensions

        const bounds = new THREE.Box3()
          .setFromObject(authModel);

        const size = bounds.getSize(
          new THREE.Vector3()
        );

        const center = bounds.getCenter(
          new THREE.Vector3()
        );

        const largestDimension = Math.max(
          size.x,
          size.y,
          size.z
        );

        const scale =
          largestDimension > 0
            ? 28 / largestDimension
            : 1;

        authModel.scale.setScalar(scale);

        authModel.position.set(
          -center.x * scale,
          -bounds.min.y * scale,
          -center.z * scale
        );

        modelGroup.add(authModel);

        // Play embedded GLB animations

        if (gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(authModel);

          gltf.animations.forEach((clip) => {
            mixer.clipAction(clip).play();
          });
        }

        console.log(
          "MorphiX GLB model loaded successfully",
          gltf
        );
      },

      (progress) => {
        if (progress.total > 0) {
          console.log(
            "Loading 3D scene:",
            Math.round(
              (progress.loaded / progress.total) * 100
            ) + "%"
          );
        }
      },

      (error) => {
        console.error(
          "MorphiX GLB loading failed:",
          error
        );
      }
    );

    // =========================================
    // MOUSE PARALLAX
    // =========================================

    const pointer = {
      x: 0,
      y: 0,
    };

    function handlePointer(event) {
      pointer.x =
        (event.clientX / window.innerWidth - 0.5) * 2;

      pointer.y =
        (event.clientY / window.innerHeight - 0.5) * 2;
    }

    window.addEventListener(
      "pointermove",
      handlePointer
    );

    // =========================================
    // RESPONSIVE CAMERA
    // =========================================

    function resize() {
      const width = mount.clientWidth;
      const height = mount.clientHeight;

      if (!width || !height) return;

      camera.aspect = width / height;

      if (width < 760) {
        baseCameraPosition.set(13, 12, 26);

        cameraTarget.set(0, 2.5, 0);

        camera.fov = 45;
      } else {
        baseCameraPosition.set(13, 10, 18);

        cameraTarget.set(2.5, 2.5, 0);

        camera.fov = 38;
      }

      camera.position.copy(baseCameraPosition);

      camera.lookAt(cameraTarget);

      camera.updateProjectionMatrix();

      renderer.setSize(width, height);

      composer.setSize(width, height);
    }

    const observer = new ResizeObserver(resize);

    observer.observe(mount);

    resize();

    // =========================================
    // CONTINUOUS ANIMATION
    // =========================================

    const clock = new THREE.Clock();

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    function animate() {
      if (disposed) return;

      const delta = Math.min(
        clock.getDelta(),
        0.05
      );

      const elapsed = clock.elapsedTime;

      if (!reduceMotion) {
        if (mixer) {
          mixer.update(delta);
        }

        // Smooth camera movement

        camera.position.x +=
          (
            baseCameraPosition.x +
            pointer.x * 0.35 -
            camera.position.x
          ) * 0.035;

        camera.position.y +=
          (
            baseCameraPosition.y -
            pointer.y * 0.2 -
            camera.position.y
          ) * 0.035;

        camera.lookAt(cameraTarget);

        // Subtle golden lighting pulse

        goldLight.intensity =
          85 + Math.sin(elapsed * 0.8) * 8;

        rimLight.intensity =
          65 + Math.sin(elapsed * 0.5) * 5;
      }

      composer.render();

      frameId = requestAnimationFrame(animate);
    }

    animate();

    // =========================================
    // CLEANUP
    // =========================================

    return () => {
      disposed = true;

      cancelAnimationFrame(frameId);

      observer.disconnect();

      window.removeEventListener(
        "pointermove",
        handlePointer
      );

      if (mixer) {
        mixer.stopAllAction();

        if (authModel) {
          mixer.uncacheRoot(authModel);
        }
      }

      if (authModel) {
        disposeModel(authModel);
      }

      mainLight.shadow.dispose();

      bloomPass.dispose();
      outputPass.dispose();
      composer.dispose();

      environment.dispose();
      pmrem.dispose();

      renderer.dispose();

      if (mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="mx-real-auth-scene"
      aria-hidden="true"
    />
  );
}

// =============================================
// SHARED LOGIN / REGISTER LAYOUT
// =============================================

export default function AuthLayout({ children }) {
  const { pathname } = useLocation();

  const isRegister = pathname === "/register";

  return (
    <main
      className={`mxa-page mx-dimensional-auth mx-real-auth ${
        isRegister
          ? "mxa-register-page"
          : "mxa-login-page"
      }`}
    >
      {/* Actual GLB environment */}

      <AuthScene />

      {/* Cinematic vignette */}

      <div className="mx-real-auth-vignette" />

      {/* Left visual area */}

      <section className="mx-real-auth-visual">

        <header className="mx-dimensional-header">

          <Link
            to="/"
            className="mx-dimensional-brand"
          >
            <Box
              size={30}
              strokeWidth={1.5}
            />

            <span>
              Morphi<b>X</b>
            </span>
          </Link>

          <Link
            to="/"
            className="mx-dimensional-back"
          >
            <ArrowLeft size={15} />

            Back to home
          </Link>

        </header>

        <div className="mx-real-scene-label">

          <span className="mx-real-status-dot" />

          <span>
            MORPHIX / CREATIVE ENGINE
          </span>

        </div>

      </section>

      {/* Authentication panel */}

      <section
        className="
          mxa-panel
          mx-dimensional-panel
          mx-real-auth-panel
        "
      >
        <div
          className="
            mxa-form-container
            mx-dimensional-form
          "
          key={pathname}
        >
          {children}
        </div>

        <footer className="mx-dimensional-footer">

          <span>© 2026 MorphiX</span>

          <span>Beyond Dimensions.</span>

        </footer>

      </section>

    </main>
  );
}