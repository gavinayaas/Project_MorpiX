
import * as THREE from "three";

import { GLTFLoader } from
  "three/examples/jsm/loaders/GLTFLoader.js";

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

    scene.background = new THREE.Color("#f1f3f6");

    scene.add(model);

    const bounds = new THREE.Box3()
      .setFromObject(model);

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

    model.position.sub(center);

    const camera = new THREE.PerspectiveCamera(
      35,
      1.3,
      0.001,
      radius * 30 + 1
    );

    camera.position
      .set(1, 0.65, 1)
      .normalize()
      .multiplyScalar(
        radius /
          Math.sin(
            THREE.MathUtils.degToRad(17.5)
          ) *
          1.15
      );

    camera.lookAt(0, 0, 0);

    scene.add(
      new THREE.HemisphereLight(
        0xffffff,
        0x999999,
        2.2
      )
    );

    const key = new THREE.DirectionalLight(
      0xffffff,
      3
    );

    key.position.set(3, 5, 4);

    scene.add(key);

    const fill = new THREE.DirectionalLight(
      0xffe0ca,
      1.5
    );

    fill.position.set(-3, 2, -4);

    scene.add(fill);

    renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    });

    renderer.setSize(390, 300, false);

    renderer.setPixelRatio(1);

    renderer.outputColorSpace =
      THREE.SRGBColorSpace;

    renderer.toneMapping =
      THREE.ACESFilmicToneMapping;

    renderer.render(scene, camera);

    return renderer.domElement.toDataURL(
      "image/webp",
      0.86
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

    resources.forEach((resource) =>
      resource.dispose()
    );

    renderer?.dispose();

    renderer?.forceContextLoss();
  }
}
