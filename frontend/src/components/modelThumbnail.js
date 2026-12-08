import * as THREE from "three";

import {
  GLTFLoader,
} from "three/examples/jsm/loaders/GLTFLoader.js";

const cache = new Map();

let queue = Promise.resolve();

export function thumbnail(url) {
  if (cache.has(url)) {
    return cache.get(url);
  }

  const task = queue.then(() => render(url));

  queue = task.catch(() => {});

  cache.set(url, task);

  task.catch(() => cache.delete(url));

  return task;
}

async function render(url) {
  const gltf = await new GLTFLoader().loadAsync(url);

  const model = gltf.scene;

  let renderer;

  try {
    const scene = new THREE.Scene();

    // Transparent thumbnail background
    scene.background = null;

    scene.add(model);

    model.updateMatrixWorld(true);

    const bounds = new THREE.Box3().setFromObject(model);

    const size = bounds.getSize(
      new THREE.Vector3()
    );

    const center = bounds.getCenter(
      new THREE.Vector3()
    );

    const radius = Math.max(
      size.length() / 2,
      0.001
    );

    // Automatically center every model
    model.position.sub(center);

    const camera = new THREE.PerspectiveCamera(
      35,
      1.3,
      Math.max(radius / 1000, 0.000001),
      radius * 30 + 1
    );

    // Automatically fit differently sized models
    camera.position
      .set(1, 0.65, 1)
      .normalize()
      .multiplyScalar(
        radius /
        Math.sin(
          THREE.MathUtils.degToRad(17.5)
        ) *
        1.05
      );

    camera.lookAt(0, 0, 0);

    // Soft professional lighting
    scene.add(
      new THREE.HemisphereLight(
        0xfff5e6,
        0x77716a,
        2.4
      )
    );

    // Main studio light
    const key = new THREE.DirectionalLight(
      0xffffff,
      3.5
    );

    key.position.set(3, 5, 4);

    scene.add(key);

    // Warm champagne fill light
    const fill = new THREE.DirectionalLight(
      0xffe8c4,
      1.8
    );

    fill.position.set(-3, 2, -4);

    scene.add(fill);

    // Rim light
    const rim = new THREE.DirectionalLight(
      0xfff1dc,
      1.5
    );

    rim.position.set(0, 4, -5);

    scene.add(rim);

    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });

    renderer.setPixelRatio(1);

    renderer.setSize(520, 400, false);

    renderer.setClearColor(0x000000, 0);

    renderer.outputColorSpace =
      THREE.SRGBColorSpace;

    renderer.toneMapping =
      THREE.ACESFilmicToneMapping;

    renderer.toneMappingExposure = 1.15;

    renderer.render(scene, camera);

    // PNG preserves transparent background
    return renderer.domElement.toDataURL(
      "image/png"
    );

  } finally {
    const resources = new Set();

    model.traverse((object) => {
      if (object.geometry) {
        resources.add(object.geometry);
      }

      const materials = Array.isArray(
        object.material
      )
        ? object.material
        : [object.material];

      for (const material of materials) {
        if (!material) continue;

        resources.add(material);

        Object.values(material).forEach(
          (value) => {
            if (value?.isTexture) {
              resources.add(value);
            }
          }
        );
      }
    });

    resources.forEach(
      (resource) => resource.dispose()
    );

    renderer?.dispose();

    renderer?.forceContextLoss();
  }
}