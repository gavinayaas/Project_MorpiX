import logging
import uuid
import tempfile
from pathlib import Path

import numpy as np
import trimesh

from app.core.config import settings
from app.services.triposr_service import generate_3d_models
from app.services.segmentation_service import segment_image

logger = logging.getLogger("morphix.scene")

MAX_SCENE_OBJECTS = 4


def generate_scene(
    image_path,
    job_id,
    objects=None,
    progress=None
):

    models_dir = Path(settings.storage_dir) / "models"
    models_dir.mkdir(parents=True, exist_ok=True)

    combined = trimesh.Scene()

    generated = 0
    failures = []

    with tempfile.TemporaryDirectory(
        prefix="morphix-scene-"
    ) as directory:

        if objects is None:

            objects = segment_image(
                image_path,
                directory
            )

        if not objects:
            raise RuntimeError(
                "No suitable objects detected in the image"
            )

        objects = objects[:MAX_SCENE_OBJECTS]

        for index, item in enumerate(objects):

            temporary_id = str(uuid.uuid4())

            if progress:
                progress(
                    20 + int(70 * index / len(objects)),
                    f"Reconstructing object {index + 1} "
                    f"of {len(objects)}"
                )

            try:

                logger.info(
                    "Generating scene object %s/%s",
                    index + 1,
                    len(objects)
                )

                result = generate_3d_models(
                    Path(item["path"]),
                    temporary_id
                )

                source = trimesh.load(
                    result["glb_path"],
                    force="scene"
                )

                if not source.geometry:
                    raise RuntimeError("Empty object geometry")

                mesh = source.to_geometry()

                if not isinstance(mesh, trimesh.Trimesh):
                    raise RuntimeError("Unsupported geometry")

                mesh = mesh.copy()

                bounds = mesh.bounds
                extents = mesh.extents

                mesh.apply_translation(
                    -mesh.centroid
                )

                target_height = max(
                    item["relative_height"] * 6,
                    0.25
                )

                current_height = max(
                    float(extents[1]),
                    0.00001
                )

                mesh.apply_scale(
                    target_height / current_height
                )

                x_position = (
                    item["center_x"] - 0.5
                ) * 12

                y_position = -float(
                    mesh.bounds[0][1]
                )

                mesh.apply_translation([
                    x_position,
                    y_position,
                    0
                ])

                combined.add_geometry(
                    mesh,
                    node_name=f"Object_{index + 1}",
                    geom_name=f"Geometry_{index + 1}"
                )

                generated += 1

            except Exception as exc:

                failures.append(
                    f"Object {index + 1}: {exc}"
                )

                logger.exception(
                    "Scene object generation failed"
                )

            finally:

                for extension in [".obj", ".glb"]:

                    (
                        models_dir /
                        f"{temporary_id}{extension}"
                    ).unlink(missing_ok=True)

    if generated == 0:
        raise RuntimeError(
            "All scene objects failed to generate. "
            + "; ".join(failures)
        )

    if progress:
        progress(95, "Assembling final 3D scene")

    glb_path = models_dir / f"{job_id}.glb"
    obj_path = models_dir / f"{job_id}.obj"

    combined.export(
        str(glb_path),
        file_type="glb"
    )

    combined.export(
        str(obj_path),
        file_type="obj"
    )

    return {
        "glb_filename": glb_path.name,
        "obj_filename": obj_path.name,
        "glb_path": str(glb_path),
        "obj_path": str(obj_path),
        "generated_objects": generated,
        "failed_objects": len(failures),
        "warnings": failures
    }
