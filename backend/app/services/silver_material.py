from pathlib import Path
from time import perf_counter

import numpy as np
import trimesh
import fast_simplification


def apply_silver_material(
    source_path,
    output_path,
    target_faces=100000,
):
    start = perf_counter()

    source_path = Path(source_path)
    output_path = Path(output_path)

    scene = trimesh.load(
        str(source_path),
        file_type="glb",
        force="scene",
        process=False,
    )

    meshes = [
        mesh for mesh in scene.geometry.values()
        if isinstance(mesh, trimesh.Trimesh)
    ]

    if not meshes:
        raise RuntimeError("No valid geometry found.")

    total_faces = sum(len(mesh.faces) for mesh in meshes)

    material = trimesh.visual.material.PBRMaterial(
        name="MorphiX Satin Silver",
        baseColorFactor=[191, 195, 199, 255],
        metallicFactor=0.25,
        roughnessFactor=0.55,
        doubleSided=True,
    )

    for name, mesh in list(scene.geometry.items()):

        if not isinstance(mesh, trimesh.Trimesh):
            continue

        original_faces = len(mesh.faces)

        budget = min(
            original_faces,
            max(
                1000,
                int(target_faces * original_faces / total_faces)
            )
        )

        if original_faces > budget:

            try:
                vertices, faces = fast_simplification.simplify(
                    np.ascontiguousarray(
                        mesh.vertices,
                        dtype=np.float64
                    ),
                    np.ascontiguousarray(
                        mesh.faces,
                        dtype=np.int32
                    ),
                    target_count=budget,
                )

                if len(vertices) >= 3 and len(faces) > 0:
                    mesh = trimesh.Trimesh(
                        vertices=vertices,
                        faces=faces,
                        process=False,
                    )

            except Exception as error:
                print(
                    "[MorphiX] Simplification skipped:",
                    error,
                    flush=True,
                )

        mesh.visual = trimesh.visual.TextureVisuals(
            material=material,
        )

        scene.geometry[name] = mesh

        print(
            f"[MorphiX] Faces: {original_faces} -> {len(mesh.faces)}",
            flush=True,
        )

    output_path.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    scene.export(
        str(output_path),
        file_type="glb",
    )

    print(
        "[MorphiX] Optimized silver model:",
        round(output_path.stat().st_size / 1048576, 2),
        "MB",
        flush=True,
    )

    print(
        "[MorphiX] Processing time:",
        round(perf_counter() - start, 2),
        "seconds",
        flush=True,
    )

    return output_path
