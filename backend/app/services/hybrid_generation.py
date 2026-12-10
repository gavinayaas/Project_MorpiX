import os
import shutil
import tempfile
import hashlib

from pathlib import Path
from gradio_client import handle_file

from app.core.config import settings

from app.services.advanced_generation import (
    create_client,
    find_files,
    validate_glb,
    prepare_source,
)

from app.services.cpu_texture_service import (
    project_texture,
)

from app.services.material_refinement import (
    refine_glb_materials,
)


def generate_hybrid_model(
    image_path,
    job_id,
    progress_callback=None,
):

    def update(percent, message):
        print(
            f"[MorphiX Hybrid] {percent}% - {message}",
            flush=True,
        )

        if progress_callback:
            progress_callback(percent, message)

    models_dir = Path(settings.storage_dir) / "models"

    models_dir.mkdir(
        parents=True,
        exist_ok=True,
    )

    glb_filename = f"{job_id}.glb"
    obj_filename = f"{job_id}.obj"

    glb_path = models_dir / glb_filename
    obj_path = models_dir / obj_filename

    with tempfile.TemporaryDirectory() as directory:

        directory = Path(directory)

        update(10, "Preparing source image")

        image = prepare_source(
            image_path,
            directory / "source.png",
        )

        cache_dir = (
            Path(settings.storage_dir)
            / "geometry_cache"
        )

        cache_dir.mkdir(
            parents=True,
            exist_ok=True,
        )

        image_hash = hashlib.sha256(
            Path(image_path).read_bytes()
        ).hexdigest()

        cached_geometry = (
            cache_dir / f"{image_hash}.glb"
        )

        geometry = directory / "geometry.glb"

        if cached_geometry.is_file():

            update(
                35,
                "Restoring cached high-resolution geometry",
            )

            validate_glb(cached_geometry)

            shutil.copy2(
                cached_geometry,
                geometry,
            )

        else:

            if os.getenv("MORPHIX_CACHE_ONLY") == "1":
                raise RuntimeError(
                    "GPU quota unavailable. "
                    "Upload the original cached demonstration image."
                )

            update(20, "Connecting to Hunyuan3D")

            client = create_client(
                os.getenv(
                    "HUNYUAN_SPACE_URL",
                    "tencent/Hunyuan3D-2.1",
                )
            )

            update(
                35,
                "Reconstructing high-resolution geometry",
            )

            result = client.predict(
                image=handle_file(str(image)),
                mv_image_front=None,
                mv_image_back=None,
                mv_image_left=None,
                mv_image_right=None,
                steps=25,
                guidance_scale=5.0,
                seed=1234,
                octree_resolution=256,
                check_box_rembg=True,
                num_chunks=8000,
                randomize_seed=False,
                api_name="/shape_generation",
            )

            models = [
                path
                for path in find_files(result[0])
                if path.suffix.lower() == ".glb"
            ]

            if not models:
                raise RuntimeError(
                    "Hunyuan3D returned no geometry"
                )

            shutil.copy2(models[0], geometry)

            validate_glb(geometry)

            shutil.copy2(
                geometry,
                cached_geometry,
            )

        update(
            65,
            "Validating reconstructed geometry",
        )

        validate_glb(geometry)

        update(
            75,
            "Reconstructing surface colours",
        )

        coloured = directory / "coloured.glb"

        project_texture(
            mesh_path=geometry,
            image_path=image,
            output_path=coloured,
            yaw=45,
            pitch=20,
        )

        update(
            90,
            "Refining surface materials",
        )

        refined = directory / "refined.glb"

        refine_glb_materials(
            coloured,
            refined,
            metallic=0.05,
            roughness=0.65,
        )

        scene = validate_glb(refined)

        update(95, "Exporting final model")

        scene.export(
            str(obj_path),
            file_type="obj",
        )

        shutil.copy2(
            refined,
            glb_path,
        )

    update(100, "Generation completed")

    return {
        "obj_filename": obj_filename,
        "glb_filename": glb_filename,
        "obj_path": str(obj_path),
        "glb_path": str(glb_path),
        "engine": "Hunyuan3D Hybrid",
    }
