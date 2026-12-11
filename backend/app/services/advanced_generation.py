
from app.services.model_refinement import refine_generated_model

import os
import inspect
import shutil
import tempfile
import math

from pathlib import Path

import trimesh

from PIL import Image, ImageOps
from gradio_client import Client, handle_file

from app.core.config import settings


def create_client(endpoint):

    parameters = inspect.signature(Client).parameters

    options = {}

    token = os.getenv("HF_TOKEN")

    if token:
        if "token" in parameters:
            options["token"] = token

        elif "hf_token" in parameters:
            options["hf_token"] = token

    if "verbose" in parameters:
        options["verbose"] = False

    return Client(endpoint, **options)


def prepare_source(source, destination):

    with Image.open(source) as image:

        image = ImageOps.exif_transpose(image)

        image = image.convert("RGBA")

        image.thumbnail(
            (1536, 1536),
            Image.Resampling.LANCZOS,
        )

        image.save(destination, "PNG")

    return destination


def find_files(result):

    files = []

    if isinstance(result, (str, Path)):

        path = Path(result)

        try:
            if path.is_file():
                files.append(path)
        except OSError:
            pass

    elif isinstance(result, dict):

        for value in result.values():
            files.extend(find_files(value))

    elif isinstance(result, (list, tuple)):

        for value in result:
            files.extend(find_files(value))

    return files


def validate_glb(path):

    with open(path, "rb") as file:

        if file.read(4) != b"glTF":

            raise RuntimeError(
                "Invalid GLB file returned by provider."
            )

    scene = trimesh.load(
        str(path),
        file_type="glb",
        force="scene",
        process=False,
    )

    meshes = [
        mesh
        for mesh in scene.geometry.values()
        if isinstance(mesh, trimesh.Trimesh)
    ]

    vertices = sum(
        len(mesh.vertices)
        for mesh in meshes
    )

    faces = sum(
        len(mesh.faces)
        for mesh in meshes
    )

    if vertices < 100 or faces < 100:

        raise RuntimeError(
            "Generated mesh contains insufficient geometry."
        )

    for mesh in meshes:

        if not all(
            math.isfinite(float(value))
            for value in mesh.bounds.flatten()
        ):
            raise RuntimeError(
                "Generated mesh contains invalid coordinates."
            )

    print(
        f"[MorphiX] Validated mesh: "
        f"{vertices} vertices, {faces} faces",
        flush=True,
    )

    return scene


def generate_sf3d(image_path):

    endpoint = os.getenv(
        "SF3D_SPACE_URL",
        "stabilityai/stable-fast-3d",
    )

    client = create_client(endpoint)

    result = client.predict(

        input_image=handle_file(
            str(image_path)
        ),

        foreground_ratio=0.90,

        remesh_option="Triangle",

        vertex_count=18000,

        texture_size=2048,

        api_name=os.getenv(
            "SF3D_API_NAME",
            "/run_button",
        ),
    )

    files = find_files(result)

    for path in files:

        if path.suffix.lower() == ".glb":
            return path

    raise RuntimeError(
        "Stable Fast 3D did not return a GLB model."
    )


def generate_hunyuan(image_path):

    endpoint = os.getenv(
        "HUNYUAN_SPACE_URL",
        "tencent/Hunyuan3D-2.1",
    )

    client = create_client(endpoint)

    result = client.predict(

        image=handle_file(
            str(image_path)
        ),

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

        api_name=os.getenv(
            "HUNYUAN_API_NAME",
            "/generation_all",
        ),
    )

    if not isinstance(result, (list, tuple)):
        raise RuntimeError(
            "Unexpected Hunyuan3D response."
        )

    if len(result) < 2:
        raise RuntimeError(
            "Hunyuan3D returned incomplete results."
        )

    geometry_files = find_files(result[0])

    texture_files = find_files(result[1])

    if not geometry_files or not texture_files:

        raise RuntimeError(
            "Geometry or textured model is missing."
        )

    export_result = client.predict(

        file_out=handle_file(
            str(geometry_files[0])
        ),

        file_out2=handle_file(
            str(texture_files[0])
        ),

        file_type="glb",

        reduce_face=False,

        export_texture=True,

        target_face_num=100000,

        api_name="/on_export_click",
    )

    files = find_files(export_result)

    for path in files:

        if path.suffix.lower() == ".glb":
            return path

    raise RuntimeError(
        "Hunyuan3D textured GLB export failed."
    )


def generate_advanced_model(
    image_path,
    job_id,
    mode="fast",
    progress_callback=None,
):

    def update(percent, message):

        print(
            f"[MorphiX] {percent}% - {message}",
            flush=True,
        )

        if progress_callback:
            progress_callback(percent, message)

    models_dir = (
        Path(settings.storage_dir) / "models"
    )

    models_dir.mkdir(
        parents=True,
        exist_ok=True,
    )

    glb_filename = f"{job_id}.glb"

    obj_filename = f"{job_id}.obj"

    glb_destination = models_dir / glb_filename

    obj_destination = models_dir / obj_filename

    engine = (
        "Hunyuan3D 2.1"
        if mode == "quality"
        else "Stable Fast 3D"
    )

    with tempfile.TemporaryDirectory() as directory:

        directory = Path(directory)

        update(10, "Preparing source image")

        prepared = prepare_source(
            image_path,
            directory / "source.png",
        )

        update(
            25,
            f"Connecting to {engine}",
        )

        update(
            35,
            "Reconstructing geometry and materials",
        )

        if mode == "quality":

            source = generate_hunyuan(prepared)

        else:

            source = generate_sf3d(prepared)

        update(80, "Validating generated geometry")

        scene = validate_glb(source)

        update(90, "Preserving original textures")

        temporary_glb = (
            models_dir / f"{job_id}.tmp.glb"
        )

        temporary_obj = (
            models_dir / f"{job_id}.tmp.obj"
        )

        try:

            update(92, "Refining model materials")

            refine_generated_model(
                source,
                temporary_glb,
            )

            validate_glb(temporary_glb)

            obj_data = scene.export(
                file_type="obj"
            )

            if isinstance(obj_data, str):

                temporary_obj.write_text(
                    obj_data,
                    encoding="utf-8",
                )

            else:

                temporary_obj.write_bytes(
                    obj_data
                )

            temporary_glb.replace(
                glb_destination
            )

            temporary_obj.replace(
                obj_destination
            )

        finally:

            temporary_glb.unlink(
                missing_ok=True
            )

            temporary_obj.unlink(
                missing_ok=True
            )

        update(100, "Generation completed")

    return {

        "obj_filename": obj_filename,

        "glb_filename": glb_filename,

        "obj_path": str(obj_destination),

        "glb_path": str(glb_destination),

        "engine": engine,
    }
