import { Box3, Vector3 } from "three";

export function inspectModel(scene) {
  let meshes = 0;
  let vertices = 0;
  let triangles = 0;
  let edges = 0;
  let degenerateTriangles = 0;
  let boundaryEdges = 0;
  let nonManifoldEdges = 0;

  const materials = new Set();
  const textures = new Set();
  const components = [];

  scene.traverse((object) => {
    if (!object.isMesh) return;

    meshes++;
    components.push(object.name || object.uuid);

    const geometry = object.geometry;
    const position = geometry.attributes.position;
    const index = geometry.index;
    const count = index?.count || position?.count || 0;

    vertices += position?.count || 0;
    triangles += Math.floor(count / 3);

    const edgeMap = new Map();

    for (let i = 0; i + 2 < count; i += 3) {
      const indices = [0, 1, 2].map((k) => (index ? index.getX(i + k) : i + k));

      if (new Set(indices).size < 3) {
        degenerateTriangles++;
      }

      for (let k = 0; k < 3; k++) {
        const a = indices[k];
        const b = indices[(k + 1) % 3];

        const key = Math.min(a, b) + ":" + Math.max(a, b);

        edgeMap.set(key, (edgeMap.get(key) || 0) + 1);
      }
    }

    edges += edgeMap.size;

    for (const count of edgeMap.values()) {
      if (count === 1) boundaryEdges++;
      if (count > 2) nonManifoldEdges++;
    }

    const objectMaterials = Array.isArray(object.material)
      ? object.material
      : [object.material];

    for (const material of objectMaterials) {
      if (!material) continue;

      materials.add(material.uuid);

      for (const value of Object.values(material)) {
        if (value?.isTexture) {
          textures.add(value.uuid);
        }
      }
    }
  });

  const boundingBox = new Box3().setFromObject(scene);

  const dimensions = boundingBox.getSize(new Vector3()).toArray();

  return {
    meshes,
    vertices,
    triangles,
    edges,
    degenerateTriangles,
    boundaryEdges,
    nonManifoldEdges,
    materials: materials.size,
    textures: textures.size,
    dimensions,
    components,
    units: "model units",
  };
}
